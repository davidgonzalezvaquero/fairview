import { participantNameReader } from '../../answer/infrastructure/participantNameReader';
import { detectThemes } from '../../rovo/domain/services/detectThemes';
import { summarizePerson } from '../../rovo/domain/services/summarizePerson';
import {
  INSIGHT_SENTENCES_VERSION,
  writeInsightSentences,
} from '../../rovo/domain/services/writeInsightSentences';
import { forgeLlmInsightsGateway } from '../../rovo/infrastructure/forgeLlmInsightsGateway';
import { sqlParticipantListReader } from '../infrastructure/sqlParticipantListReader';
import { logError } from '../../shared/logError';
import type { Clock, DetectThemes, InsightSentenceWriter, TeamNameReader } from '../domain/ports';
import type { InsightSentenceDependencies } from '../domain/services/findOrWriteInsightSentences';
import type { GeneratePersonSummaryDependencies } from '../domain/services/generatePersonSummary';
import type { ReviewThemeDependencies } from '../domain/services/getReviewThemes';
import type { InsightReadDependencies } from '../domain/services/loadInsightContext';
import { appRedactionNameReader } from '../infrastructure/appRedactionNameReader';
import { forgeSummaryJobQueue } from '../infrastructure/forgeSummaryJobQueue';
import {
  appProjectMembershipReader,
  userProjectMembershipReader,
} from '../infrastructure/jiraProjectMembershipReader';
import { sha256PersonKeyProvider } from '../infrastructure/sha256PersonKeyProvider';
import { sqlInsightDataReader } from '../infrastructure/sqlInsightDataReader';
import { sqlInsightSentenceRepository } from '../infrastructure/sqlInsightSentenceRepository';
import { sqlInsightReviewRepository } from '../infrastructure/sqlInsightReviewRepository';
import { sqlPersonSummaryRepository } from '../infrastructure/sqlPersonSummaryRepository';
import { sqlReviewThemeRepository } from '../infrastructure/sqlReviewThemeRepository';
import { teamworkGraphTeamNameReader } from '../infrastructure/teamworkGraphTeamNameReader';

/** Composition root of the insight resolvers, the trigger, the consumer and the Rovo actions. */

const clock: Clock = { now: () => new Date().toISOString() };

/** Teamwork Graph can fail: Insights then loses team names and filter, not the whole page. */
const teams: TeamNameReader = {
  async listTeamNames(actorAccountId) {
    try {
      return await teamworkGraphTeamNameReader.listTeamNames(actorAccountId);
    } catch (error) {
      logError('Team name read failed', error);
      return new Map<string, string>();
    }
  },
};

const stores = {
  reviews: sqlInsightReviewRepository,
  data: sqlInsightDataReader,
  keys: sha256PersonKeyProvider,
  summaries: sqlPersonSummaryRepository,
};

/** Reads as the current user. */
export const insightReadDependencies: InsightReadDependencies = {
  ...stores,
  names: participantNameReader,
  teams,
  projects: userProjectMembershipReader,
};

/** `My results` (FV-8): no names, teams or projects. */
export const myResultsDependencies = { ...stores, participants: sqlParticipantListReader };

export const detect: DetectThemes = (material) =>
  detectThemes(material, { rovo: forgeLlmInsightsGateway });

/** Themes of a closed review: found once, then read from SQL (D-16, revised 2026-12-02). */
export const reviewThemeDependencies: ReviewThemeDependencies = {
  ...insightReadDependencies,
  detect,
  themes: sqlReviewThemeRepository,
  clock,
};

/**
 * Sentences about aggregated figures. A failure is logged here, with the code only, and the
 * use case answers ok with no sentences: Insights never breaks because of the LLM (D-18).
 */
const sentenceWriter: InsightSentenceWriter = {
  version: INSIGHT_SENTENCES_VERSION,
  async write(input) {
    const result = await writeInsightSentences(input, { rovo: forgeLlmInsightsGateway });
    if (!result.ok) console.error('Insight sentences not written', result.error.code);
    return result;
  },
};

export const insightSentenceDependencies: InsightSentenceDependencies = {
  sentenceWriter,
  sentences: sqlInsightSentenceRepository,
  clock,
};

/** Sentence of a closed review: found once per figures, then read from SQL (D-18). */
export const reviewSummaryDependencies = {
  ...insightReadDependencies,
  ...insightSentenceDependencies,
};

export const closeDependencies = { reviews: sqlInsightReviewRepository, clock };

export const enqueueDependencies = { ...stores, queue: forgeSummaryJobQueue };

/** Reads as the app: the consumer has no user. */
export const summaryDependencies: GeneratePersonSummaryDependencies = {
  ...stores,
  names: appRedactionNameReader,
  projects: appProjectMembershipReader,
  write: (material) => summarizePerson(material, { rovo: forgeLlmInsightsGateway }),
  clock,
};
