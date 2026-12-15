import type {
  EvidenceSuggestionView,
  Result,
  SearchEvidenceRequest,
  SearchEvidenceResponse,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import { loadOpenAssignment } from '../../../answer/domain/services/loadOpenAssignment';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import { searchCandidates } from '../../../evidence/domain/services/searchCandidates';
import { loadEvidenceCollection } from './loadEvidenceCollection';
import type { SuggestEvidenceDependencies } from './suggestEvidence';

const SOURCE_TIMEOUT_MS = 8_000;
const MAX_TEXT_LENGTH = 100;

/** Field by field: `description`, `activityDates` and any adapter data stay in the backend. */
export const toSuggestionView = ({
  type,
  externalId,
  title,
  url,
  detail,
}: EvidenceCandidate): EvidenceSuggestionView => ({
  type,
  externalId,
  title,
  url,
  ...(detail === undefined ? {} : { detail }),
});

/**
 * Lexical search (no LLM) over the reviewee's work in the review period. Same access rule as
 * `suggestEvidence`: the actor must own an open assignment of that review. It reads the same
 * cached collection, so typing does not hit the Teamwork Graph again.
 */
export const searchEvidence = async (
  input: SearchEvidenceRequest & { actorAccountId: string },
  dependencies: SuggestEvidenceDependencies,
): Promise<Result<SearchEvidenceResponse>> => {
  if (typeof input.text !== 'string') return err('VALIDATION_ERROR', 'Invalid request');

  const loaded = await loadOpenAssignment(input, dependencies);
  if (!loaded.ok) return loaded;
  const { assignment, review } = loaded.value;
  if (review.id !== input.reviewId) return err('NOT_FOUND', 'Assessment not found');

  const questions = await dependencies.reviews.listQuestions(review.id);
  if (!questions.some(({ id }) => id === input.questionId)) {
    return err('NOT_FOUND', 'Question not found');
  }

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

  const found = searchCandidates(collection, {
    text: input.text.slice(0, MAX_TEXT_LENGTH),
    types: input.types,
    offset: input.offset,
  });
  return ok({
    items: found.items.map(toSuggestionView),
    total: found.total,
    counts: found.counts,
  });
};
