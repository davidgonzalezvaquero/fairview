import type { Question, ReviewInsightData } from '../entities';
import type {
  Clock,
  InsightDataReader,
  InsightReviewRepository,
  PersonKeyProvider,
  PersonSummaryRepository,
  ProjectMembershipReader,
  RedactionNameReader,
  SummaryJob,
  WritePersonSummary,
} from '../ports';
import { buildHeatmap } from './buildThemesAndHeatmap';
import { listPeerComments } from './listPeerComments';
import { listPeerEligibleReviewees } from './listPeerEligibleReviewees';

type Outcome = 'DONE' | 'SKIPPED' | 'RETRY';

// TODO(D-08): wording of the context notes sent to the LLM.
const SIGNAL_TEXT = {
  POSSIBLE_CONTEXT_ISSUE: 'Possible context issue',
  LOW_EVIDENCE: 'Low evidence',
} as const;

export interface GeneratePersonSummaryDependencies {
  readonly reviews: InsightReviewRepository;
  readonly data: InsightDataReader;
  readonly keys: PersonKeyProvider;
  readonly summaries: PersonSummaryRepository;
  readonly names: RedactionNameReader;
  /** Absent only if D-13 is withdrawn. */
  readonly projects?: ProjectMembershipReader;
  readonly write: WritePersonSummary;
  readonly clock: Clock;
  /**
   * Why a retry was requested: a fixed reason and, for `WRITE`, the fixed message of the
   * failed result. Never ids or text (D-03).
   */
  readonly onRetry?: (reason: SummaryRetryReason, detail?: string) => void;
}

export type SummaryRetryReason = 'NAMES' | 'WRITE' | 'EXCEPTION';

/** Name and signal of the person's projects, without any figure. `NONE` is not a signal. */
const buildContextNotes = async (
  input: {
    readonly data: ReviewInsightData;
    readonly questions: readonly Question[];
    readonly revieweeId: string;
    readonly periodFrom: string;
    readonly periodTo: string;
  },
  reader: ProjectMembershipReader,
): Promise<readonly string[]> => {
  const projects = await reader.listProjects({
    periodFrom: input.periodFrom,
    periodTo: input.periodTo,
    participantIds: input.data.participants.map((p) => p.accountId),
  });
  const own = projects.filter((p) => p.memberAccountIds.includes(input.revieweeId));
  return buildHeatmap({
    data: input.data,
    reference: input.data,
    questions: input.questions,
    projects: own,
  }).rows.flatMap(({ projectName, signal }) =>
    signal && signal.kind !== 'NONE' ? [`${projectName}: ${SIGNAL_TEXT[signal.kind]}`] : [],
  );
};

const generate = async (
  job: SummaryJob,
  dependencies: GeneratePersonSummaryDependencies,
): Promise<Outcome> => {
  const review = await dependencies.reviews.getReview(job.reviewId);
  if (review?.status !== 'CLOSED') return 'SKIPPED';
  const data = await dependencies.data.loadReviewData(review.id);
  const person = data.participants.find(
    (p) => dependencies.keys.keyFor(review.id, p.accountId) === job.personKey,
  );
  if (!person) return 'SKIPPED';
  const revieweeId = person.accountId;
  if (!listPeerEligibleReviewees(data.assignments).has(revieweeId)) return 'SKIPPED';
  if (await dependencies.summaries.findSummary(review.id, revieweeId)) return 'SKIPPED';
  const questions = await dependencies.reviews.listQuestions(review.id);
  const comments = listPeerComments(data, questions, revieweeId);
  if (comments.length === 0) return 'SKIPPED';

  // The reader rejects unless every id has a name, so the LLM never gets unredacted text.
  const redactedNames = await dependencies.names.listRedactionNames([
    ...new Set([
      ...data.participants.map((p) => p.accountId),
      ...data.assignments.flatMap((a) => [a.revieweeId, a.reviewerId]),
    ]),
  ]);
  if (redactedNames.length === 0 || redactedNames.some((name) => !name.trim())) {
    dependencies.onRetry?.('NAMES');
    return 'RETRY';
  }
  const { periodFrom, periodTo } = review;
  const contextNotes = dependencies.projects
    ? await buildContextNotes(
        { data, questions, revieweeId, periodFrom, periodTo },
        dependencies.projects,
      )
    : [];

  const draft = await dependencies.write({ comments, redactedNames, contextNotes });
  if (!draft.ok) {
    dependencies.onRetry?.('WRITE', draft.error.message);
    return 'RETRY';
  }
  const { strengths, whereToGrow, context } = draft.value;
  await dependencies.summaries.saveSummary({
    reviewId: review.id,
    accountId: revieweeId,
    strengths,
    whereToGrow,
    context: contextNotes.length > 0 ? context : '',
    generatedAt: dependencies.clock.now(),
  });
  return 'DONE';
};

/** Queue consumer use case. `RETRY` = the queue tries again. */
export const generatePersonSummary = async (
  job: SummaryJob,
  dependencies: GeneratePersonSummaryDependencies,
): Promise<Outcome> => {
  try {
    return await generate(job, dependencies);
  } catch (error) {
    // Raw errors may carry accountIds or comment text: only the error's name is passed (D-03).
    dependencies.onRetry?.('EXCEPTION', error instanceof Error ? error.name : undefined);
    return 'RETRY';
  }
};
