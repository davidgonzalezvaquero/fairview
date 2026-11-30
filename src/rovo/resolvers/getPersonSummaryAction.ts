import { logFailure, logRejection } from '../../answer/resolvers/logFailure';
import { getPersonAnswers } from '../../insight/domain/services/getPersonAnswers';
import type { InsightContext } from '../../insight/domain/services/loadInsightContext';
import { insightReadDependencies } from '../../insight/resolvers/dependencies';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import type { PersonChoice, PersonSummaryActionResponse } from '../domain/entities';
import { listVisibleReviews } from './listVisibleReviews';
import { readActionInput } from './readActionInput';
import { resolveActionViewer, type ActionContext } from './resolveActionViewer';

const NAME = 'getPersonSummaryAction';

/** Backend only: the accountId serves to find the name. */
interface Candidate {
  readonly review: InsightContext['review'];
  readonly accountId: string;
  readonly personKey: string;
}

const listCandidates = (reviews: readonly InsightContext[]): readonly Candidate[] =>
  reviews.flatMap(({ review, participants }) =>
    participants.map(({ accountId }) => ({
      review,
      accountId,
      personKey: insightReadDependencies.keys.keyFor(review.id, accountId),
    })),
  );

/** Built field by field, so no accountId is returned (D-03). */
const toChoices = async (
  candidates: readonly Candidate[],
): Promise<Result<readonly PersonChoice[]>> => {
  const reviewIds = [...new Set(candidates.map(({ review }) => review.id))];
  const names = new Map(
    await Promise.all(
      reviewIds.map(
        async (id) => [id, await insightReadDependencies.names.listDisplayNames(id)] as const,
      ),
    ),
  );
  const choices: PersonChoice[] = [];
  for (const { review, accountId, personKey } of candidates) {
    const displayName = names.get(review.id)?.get(accountId)?.trim();
    if (!displayName) return err('INTERNAL_ERROR', 'Unable to load participant names');
    choices.push({ reviewId: review.id, reviewName: review.name, personKey, displayName });
  }
  return ok(
    choices.sort(
      (left, right) =>
        left.reviewName.localeCompare(right.reviewName) ||
        left.displayName.localeCompare(right.displayName),
    ),
  );
};

/**
 * Rovo action `get-person-summary`: reads the stored summary with the permissions of the UI
 * and never generates one. Identifiers that are unknown, invented or out of scope are
 * ignored and the actor chooses among the people they may see.
 */
export const handler = async (
  payload: unknown,
  context?: ActionContext,
): Promise<Result<PersonSummaryActionResponse>> => {
  try {
    await runMigrations();
    const viewer = await resolveActionViewer(context);
    if (!viewer.ok) return logRejection(NAME, viewer);
    const visible = await listVisibleReviews(viewer.value, insightReadDependencies);
    if (!visible.ok) return logRejection(NAME, visible);

    const reviewId = readActionInput(payload, 'reviewId');
    const personKey = readActionInput(payload, 'personKey');
    const named = visible.value.filter(({ review }) => review.id === reviewId);
    const candidates = listCandidates(named.length > 0 ? named : visible.value);
    const matched = candidates.filter((candidate) => candidate.personKey === personKey);
    const ignored =
      (reviewId !== undefined && named.length === 0) ||
      (personKey !== undefined && matched.length === 0);
    const options = matched.length > 0 ? matched : candidates;
    const [target] = options;

    // Never choose for the actor when what they asked for was not found.
    if (!target || options.length > 1 || ignored) {
      const choices = await toChoices(options);
      if (!choices.ok) return logRejection(NAME, choices);
      assertNoPeerAuthorLeak(choices.value);
      return ok({ choices: choices.value });
    }

    const person = await getPersonAnswers(
      { reviewId: target.review.id, personKey: target.personKey, viewer: viewer.value },
      insightReadDependencies,
    );
    if (!person.ok) return logRejection(NAME, person);
    const response = { summary: person.value.summary ?? null };
    assertNoPeerAuthorLeak(response);
    return ok(response);
  } catch (error) {
    logFailure(NAME, error);
    return err('INTERNAL_ERROR', 'Unable to load the summary');
  }
};
