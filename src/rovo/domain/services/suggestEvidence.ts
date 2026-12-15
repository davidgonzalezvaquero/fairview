import type {
  EvidenceCounts,
  Question,
  Result,
  SourcedEvidenceType,
  SuggestEvidenceRequest,
  SuggestEvidenceResponse,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type {
  AssessmentReviewReader,
  ParticipantNameReader,
  ReviewerAssignmentRepository,
} from '../../../answer/domain/ports';
import { loadOpenAssignment } from '../../../answer/domain/services/loadOpenAssignment';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import type { EvidenceSelectionInput } from '../entities';
import type { EvidenceCollectionCache, RovoEvidenceGateway } from '../ports';
import { guardrailRovoOutput } from './guardrailRovoOutput';
import { redactNames } from './redactNames';
import { loadEvidenceCollection } from './loadEvidenceCollection';
import { toSuggestionView } from './searchEvidence';
import { withTimeout } from './withTimeout';

// Provisional limits of the 25 s budget (block 2 contract).
const SOURCE_TIMEOUT_MS = 8_000;
const LLM_TIMEOUT_MS = 10_000;
/** The LLM reads at most this many items of the collection (before: 10 per source). */
const MAX_LLM_CANDIDATES = 40;
const MAX_SUGGESTIONS = 5;

export interface SuggestEvidenceDependencies {
  readonly assignments: ReviewerAssignmentRepository;
  readonly reviews: AssessmentReviewReader;
  readonly names: ParticipantNameReader;
  readonly sources: readonly EvidenceSource[];
  readonly filterByPeriod: FilterEvidenceByPeriod;
  readonly rovo: RovoEvidenceGateway;
  readonly onFailure: (
    stage: SourcedEvidenceType | 'NAMES' | 'LLM' | 'CACHE',
    error: unknown,
  ) => void;
  /** Keeps the collection read from the sources for a few minutes. */
  readonly cache?: EvidenceCollectionCache;
  readonly timeouts?: { readonly sourceMs: number; readonly llmMs: number };
}

interface SelectionContext {
  readonly reviewId: string;
  readonly question: Question;
  /** accountIds whose names must be readable before anything is sent to the LLM. */
  readonly requiredAccountIds: readonly string[];
  readonly candidates: readonly EvidenceCandidate[];
}

const namedError = (name: string): Error => Object.assign(new Error(name), { name });

/** Redacted, field-by-field LLM input. `undefined` when names cannot be read (D-03). */
const buildSelectionInput = async (
  { reviewId, question, requiredAccountIds, candidates }: SelectionContext,
  dependencies: SuggestEvidenceDependencies,
): Promise<EvidenceSelectionInput | undefined> => {
  try {
    const names = await dependencies.names.listDisplayNames(reviewId);
    if (!requiredAccountIds.every((accountId) => names.get(accountId)?.trim())) {
      throw namedError('MissingParticipantNames');
    }
    const accountIds = new Set([...names.keys(), ...requiredAccountIds]);
    const redact = (text: string): string => {
      let safe = text.replace(/https?:\/\/\S+/gi, '[link]');
      for (const accountId of accountIds) safe = safe.split(accountId).join('[id]');
      return redactNames(safe, names.values());
    };
    return {
      question: {
        title: redact(question.title),
        helpText: question.helpText === undefined ? undefined : redact(question.helpText),
        competency: redact(question.competency),
      },
      candidates: candidates.map((candidate, index) => ({
        ref: `e${index + 1}`,
        type: candidate.type,
        title: redact(candidate.title),
      })),
      maxItems: MAX_SUGGESTIONS,
    };
  } catch (error) {
    dependencies.onFailure('NAMES', error);
    return undefined;
  }
};

/** The LLM's choice, or `undefined` when it is down, slow or returns anything unexpected. */
const selectWithRovo = async (
  input: EvidenceSelectionInput,
  candidates: readonly EvidenceCandidate[],
  dependencies: SuggestEvidenceDependencies,
): Promise<readonly EvidenceCandidate[] | undefined> => {
  const byRef = new Map(input.candidates.map(({ ref }, index) => [ref, candidates[index]]));
  try {
    const raw = await withTimeout(
      () => dependencies.rovo.suggestEvidence(input),
      dependencies.timeouts?.llmMs ?? LLM_TIMEOUT_MS,
    );
    const checked = guardrailRovoOutput(raw, [...byRef.keys()], input.maxItems);
    if (!checked.ok) throw namedError('RovoOutputRejected');
    return checked.value.flatMap((ref) => byRef.get(ref) ?? []);
  } catch (error) {
    dependencies.onFailure('LLM', error);
    return undefined;
  }
};

/** Items per type of the whole collection, so the panel can show the type filters. */
const countByType = (collection: readonly EvidenceCandidate[]): EvidenceCounts => {
  const counts: Partial<Record<SourcedEvidenceType, number>> = {};
  for (const { type } of collection) counts[type] = (counts[type] ?? 0) + 1;
  return counts;
};

/** Field by field: `activityDates` and any extra adapter data never reach the client. */
const toResponse = (
  candidates: readonly EvidenceCandidate[],
  collection: readonly EvidenceCandidate[],
  selectedByRovo: boolean,
): SuggestEvidenceResponse => ({
  selectedByRovo,
  total: collection.length,
  counts: countByType(collection),
  items: candidates
    .slice(0, MAX_SUGGESTIONS)
    .map(toSuggestionView),
});

/**
 * Evidence of the reviewee's work inside the review period for one question. The backend
 * searches, filters and checks access; the LLM only picks and orders references. If it
 * cannot, items are taken in turns per source, most recent first.
 */
export const suggestEvidence = async (
  input: SuggestEvidenceRequest & { actorAccountId: string },
  dependencies: SuggestEvidenceDependencies,
): Promise<Result<SuggestEvidenceResponse>> => {
  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;
  if (review.id !== input.reviewId) return err('NOT_FOUND', 'Assessment not found');

  const questions = await dependencies.reviews.listQuestions(review.id);
  const question = questions.find(({ id }) => id === input.questionId);
  if (!question) return err('NOT_FOUND', 'Question not found');

  const collection = await loadEvidenceCollection(
    {
      reviewerId: assignment.reviewerId,
      revieweeId: assignment.revieweeId,
      periodFrom: review.periodFrom,
      periodTo: review.periodTo,
    },
    {
      sources: dependencies.sources,
      filterByPeriod: dependencies.filterByPeriod,
      onFailure: dependencies.onFailure,
      timeoutMs: dependencies.timeouts?.sourceMs ?? SOURCE_TIMEOUT_MS,
      cache: dependencies.cache,
    },
  );
  if (!collection) return err('INTERNAL_ERROR', 'Unable to load evidence');
  if (collection.length === 0) return ok(toResponse([], collection, false));
  const candidates = collection.slice(0, MAX_LLM_CANDIDATES);

  const selectionInput = await buildSelectionInput(
    {
      reviewId: review.id,
      question,
      requiredAccountIds: [assignment.revieweeId, assignment.reviewerId],
      candidates,
    },
    dependencies,
  );
  const selected = selectionInput
    ? await selectWithRovo(selectionInput, candidates, dependencies)
    : undefined;
  return ok(toResponse(selected ?? collection, collection, selected !== undefined));
};
