import { participantNameReader } from '../../../answer/infrastructure/participantNameReader';
import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { forgeLlmInsightsGateway } from '../../../rovo/infrastructure/forgeLlmInsightsGateway';
import { findPeerAuthorLeak } from '../../../shared/anonymity';
import {
  dataset,
  namesFor,
  questions,
  review,
  teamNames,
} from '../../domain/services/__fixtures__/insightFakes';
import { sqlInsightDataReader } from '../../infrastructure/sqlInsightDataReader';
import { sqlInsightReviewRepository } from '../../infrastructure/sqlInsightReviewRepository';
import { sqlParticipantListReader } from '../../infrastructure/sqlParticipantListReader';
import { sqlSubmissionPresenceReader } from '../../infrastructure/sqlSubmissionPresenceReader';
import { teamworkGraphTeamNameReader } from '../../infrastructure/teamworkGraphTeamNameReader';
import { handler as getCrossPeriodInsights } from '../getCrossPeriodInsights';
import { handler as getCrossPeriodSummaries } from '../getCrossPeriodSummaries';
import { handler as getCrossPeriodThemes } from '../getCrossPeriodThemes';

jest.mock('../../infrastructure/sqlCrossPeriodThemeRepository', () => ({
  sqlCrossPeriodThemeRepository: {
    findThemes: jest.fn(async () => null),
    saveThemes: jest.fn(async () => undefined),
  },
}));
jest.mock('../../infrastructure/sqlInsightSentenceRepository', () => ({
  sqlInsightSentenceRepository: {
    findSentences: jest.fn(async () => null),
    saveSentences: jest.fn(async () => undefined),
  },
}));
jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../../identity/infrastructure/sqlAppConfigStore', () => ({
  sqlAppConfigStore: { getHrAccess: jest.fn(async () => ({ hrGroups: ['hr-group'], includeJiraAdmins: false })) },
}));
jest.mock('../../../answer/infrastructure/participantNameReader', () => ({
  participantNameReader: { listDisplayNames: jest.fn() },
}));
jest.mock('../../infrastructure/sqlParticipantListReader', () => ({
  sqlParticipantListReader: { listParticipants: jest.fn(), listParticipantsByReviews: jest.fn() },
}));
jest.mock('../../infrastructure/sqlInsightReviewRepository', () => ({
  sqlInsightReviewRepository: { listQuestionsByReviews: jest.fn(), listReviewsByStatus: jest.fn() },
}));
jest.mock('../../infrastructure/sqlInsightDataReader', () => ({
  sqlInsightDataReader: { loadReviewsData: jest.fn() },
}));
jest.mock('../../infrastructure/sqlSubmissionPresenceReader', () => ({
  sqlSubmissionPresenceReader: { listReviewIdsWithSubmissions: jest.fn() },
}));
jest.mock('../../infrastructure/sqlPersonSummaryRepository', () => ({
  sqlPersonSummaryRepository: {},
}));
jest.mock('../../infrastructure/teamworkGraphTeamNameReader', () => ({
  teamworkGraphTeamNameReader: { listTeamNames: jest.fn() },
}));
jest.mock('../../infrastructure/jiraProjectMembershipReader', () => ({
  userProjectMembershipReader: { listProjects: jest.fn() },
  appProjectMembershipReader: { listProjects: jest.fn() },
}));
jest.mock('../../infrastructure/appRedactionNameReader', () => ({
  appRedactionNameReader: { listRedactionNames: jest.fn() },
}));
jest.mock('../../infrastructure/forgeSummaryJobQueue', () => ({
  forgeSummaryJobQueue: { enqueue: jest.fn() },
}));
jest.mock('../../../rovo/infrastructure/forgeLlmInsightsGateway', () => ({
  forgeLlmInsightsGateway: { detectThemes: jest.fn(), writeInsightSentences: jest.fn() },
}));

// People 1-3 report to `acc-boss`; person 4 does not and is alone in team `t2`.
const data = dataset(
  { n: 1, manager: 'acc-boss' },
  { n: 2, manager: 'acc-boss' },
  { n: 3, manager: 'acc-boss' },
  { n: 4, teamId: 't2' },
);
const reviews = [
  { ...review, id: 'r0', periodTo: '2025-12-31', closedAt: '2026-01-15T00:00:00.000Z' },
  review,
];

type Handler = typeof getCrossPeriodInsights;

const invoke = (handler: Handler, functionKey: string, payload: unknown): Promise<unknown> =>
  handler({
    call: { functionKey, payload: payload as Record<string, unknown> },
    context: {},
  } as Parameters<Handler>[0]);

const SENTENCES = {
  peerAverage: 'Average peer rating stayed at 4 across both reviews.',
  ratingsWithEvidence: 'Ratings with evidence held at 100% across both reviews.',
  completion: 'Completion held at 100% across both reviews.',
  selfPeersGap: 'Self and peers stayed at the same level.',
  competencies: 'All 2 competencies stayed stable.',
  evidence: 'Evidence stayed at 100%.',
};

const callBoth = (payload: unknown): readonly (() => Promise<unknown>)[] => [
  () => invoke(getCrossPeriodInsights, 'getCrossPeriodInsights', payload),
  () => invoke(getCrossPeriodThemes as Handler, 'getCrossPeriodThemes', payload),
  () => invoke(getCrossPeriodSummaries as Handler, 'getCrossPeriodSummaries', payload),
];

const actAs = (accountId: string, groups: readonly string[] = []): void => {
  jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockResolvedValue({ accountId, groups });
};

const PRIVATE =
  /acc-|asg-|ans-|Person \d|personKey|reviewerId|revieweeId|accountId|assignmentId|answerId/;
const logged = (): string => JSON.stringify(jest.mocked(console.error).mock.calls);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockResolvedValue(reviews);
  jest
    .mocked(sqlInsightReviewRepository.listQuestionsByReviews)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, questions])));
  jest
    .mocked(sqlParticipantListReader.listParticipantsByReviews)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data.participants])));
  jest
    .mocked(sqlInsightDataReader.loadReviewsData)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data])));
  jest
    .mocked(sqlSubmissionPresenceReader.listReviewIdsWithSubmissions)
    .mockImplementation(async (ids) => new Set(ids));
  jest.mocked(participantNameReader.listDisplayNames).mockResolvedValue(namesFor(12));
  jest.mocked(teamworkGraphTeamNameReader.listTeamNames).mockResolvedValue(teamNames);
  // Odd refs belong to the older review: three of its people.
  jest
    .mocked(forgeLlmInsightsGateway.detectThemes)
    .mockResolvedValue(
      '{"themes":[{"title":"Estimates","tone":"CONCERN","refs":["c1","c3","c5"]}]}',
    );
  jest.mocked(forgeLlmInsightsGateway.writeInsightSentences).mockResolvedValue(JSON.stringify(SENTENCES));
  actAs('acc-hr', ['hr-group']);
});
afterEach(() => {
  jest.restoreAllMocks();
  jest.clearAllMocks();
});

describe('getCrossPeriodSummaries', () => {
  const summaries = (): Promise<unknown> =>
    invoke(getCrossPeriodSummaries as Handler, 'getCrossPeriodSummaries', { range: 'LAST_3_REVIEWS' });

  it.each(['the LLM fails', 'the LLM breaks the guardrail'])(
    'answers ok with no sentences when %s',
    async (cause) => {
      const gateway = jest.mocked(forgeLlmInsightsGateway.writeInsightSentences);
      if (cause === 'the LLM fails') gateway.mockRejectedValue(new Error('down for acc-1'));
      else gateway.mockResolvedValue(JSON.stringify({ ...SENTENCES, completion: 'Ranks 9 out of 5.' }));

      const result = await summaries();

      expect(result).toEqual({ ok: true, value: { hidden: false, sentences: {} } });
      expect(logged()).toMatch(/Insight sentences not written/);
      expect(logged()).not.toMatch(PRIVATE);
    },
  );

  it('lets a manager of the people see sentences about their own figures', async () => {
    actAs('acc-boss');
    expect(await summaries()).toMatchObject({ ok: true, value: { hidden: false } });
  });
});

describe('cross period resolvers', () => {
  it.each(['LAST_3_REVIEWS', 'LAST_2_YEARS'])(
    'returns both views for %s without leaking anyone',
    async (range) => {
      const [insights, themes, summaries] = await Promise.all(
        callBoth({ range }).map((call) => call()),
      );

      expect(insights).toMatchObject({
        ok: true,
        value: { reviews: [{ reviewId: 'r0' }, { reviewId: 'r1' }] },
      });
      expect(themes).toMatchObject({
        ok: true,
        value: { hidden: false, themes: [{ title: 'Estimates', trend: 'DOWN' }] },
      });
      expect(summaries).toEqual({ ok: true, value: { hidden: false, sentences: SENTENCES } });
      for (const result of [insights, themes, summaries]) {
        expect(findPeerAuthorLeak(result)).toBeUndefined();
        expect(JSON.stringify(result)).not.toMatch(PRIVATE);
      }
      expect(logged()).not.toMatch(PRIVATE);
    },
  );

  it.each([
    ['a participant', 'acc-1'],
    ['a manager of nobody', 'acc-other-boss'],
  ])('rejects %s before loading any answer', async (_who, accountId) => {
    actAs(accountId);

    for (const call of callBoth({ range: 'LAST_3_REVIEWS' })) {
      expect(await call()).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    }
    expect(sqlInsightDataReader.loadReviewsData).not.toHaveBeenCalled();
    expect(forgeLlmInsightsGateway.detectThemes).not.toHaveBeenCalled();
    expect(forgeLlmInsightsGateway.writeInsightSentences).not.toHaveBeenCalled();
    expect(logged()).not.toMatch(PRIVATE);
  });

  it('limits a manager to the teams of their people', async () => {
    actAs('acc-boss');

    const [insights] = callBoth({ range: 'LAST_3_REVIEWS' });
    expect(await insights?.()).toMatchObject({
      ok: true,
      value: { filters: { teams: [{ id: 't1', name: 'Atlas' }] } },
    });
    for (const call of callBoth({ range: 'LAST_3_REVIEWS', teamId: 't2' })) {
      expect(await call()).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    }
  });

  it.each([
    undefined,
    {},
    { range: 'ALL' },
    { range: '  ' },
    { range: 3 },
    { range: 'LAST_3_REVIEWS', teamId: 7 },
  ])('rejects %p without reading reviews', async (payload) => {
    for (const call of callBoth(payload)) {
      expect(await call()).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    }
    expect(sqlInsightReviewRepository.listReviewsByStatus).not.toHaveBeenCalled();
  });

  it('logs and returns nothing from adapter errors that carry accountIds', async () => {
    jest
      .mocked(sqlInsightReviewRepository.listReviewsByStatus)
      .mockRejectedValue(new Error('failed for acc-1 reviewed by acc-2'));

    for (const call of callBoth({ range: 'LAST_3_REVIEWS' })) {
      const result = await call();

      expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
      expect(JSON.stringify(result)).not.toMatch(PRIVATE);
    }
    expect(logged()).not.toMatch(PRIVATE);
  });
});
