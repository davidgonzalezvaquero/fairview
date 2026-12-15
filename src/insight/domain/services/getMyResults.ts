import { ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { GetMyResultsResponse, MyResultRowView, Review, ReviewInsightData } from '../entities';
import type { InsightDataReader, InsightReviewRepository, ParticipantListReader } from '../ports';
import { averageOf, evidencePercentageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';

export interface GetMyResultsDependencies {
  readonly reviews: InsightReviewRepository;
  readonly participants: Pick<ParticipantListReader, 'listParticipantsByReviews'>;
  readonly data: Pick<InsightDataReader, 'loadReviewsData'>;
}

const newestFirst = (left: MyResultRowView, right: MyResultRowView): number =>
  right.periodTo.localeCompare(left.periodTo) || left.reviewName.localeCompare(right.reviewName);

const toRow = (
  review: Review,
  actorAccountId: string,
  reviewData: ReviewInsightData,
): MyResultRowView => {
  const group = groupAnswersByPerson(reviewData)(actorAccountId);
  return {
    reviewId: review.id,
    reviewName: review.name,
    periodFrom: review.periodFrom,
    periodTo: review.periodTo,
    selfAverage: averageOf(group.selfAnswers.map((answer) => answer.rating)),
    peersHidden: !group.peerEligible,
    // `peerAnswers` is empty without 3 of 3, so both peer figures are null then (D-03).
    peersAverage: averageOf(group.peerAnswers.map((answer) => answer.rating)),
    evidencePercentage: evidencePercentageOf(group.peerAnswers),
    ...(review.isSample ? { isSample: true } : {}),
  };
};

/**
 * The actor's own results. `actorAccountId` comes from the backend context only. Participants
 * and answers are read for all the reviews at once (IN), never one query per review.
 */
export const getMyResults = async (
  input: { readonly actorAccountId: string },
  dependencies: GetMyResultsDependencies,
): Promise<Result<GetMyResultsResponse>> => {
  const { actorAccountId } = input;
  const closed = (
    await dependencies.reviews.listReviewsByStatus('CLOSED', {
      kind: 'OWNED_BY',
      accountId: actorAccountId,
    })
  ).filter((review) => review.status === 'CLOSED');
  const participantsOf = await dependencies.participants.listParticipantsByReviews(
    closed.map((review) => review.id),
  );
  const mine = closed.filter((review) =>
    (participantsOf.get(review.id) ?? []).some(
      (participant) => participant.accountId === actorAccountId,
    ),
  );
  if (mine.length === 0) return ok({ results: [] });
  const dataOf = await dependencies.data.loadReviewsData(mine.map((review) => review.id));
  const rows = mine.map((review) =>
    toRow(
      review,
      actorAccountId,
      dataOf.get(review.id) ?? { participants: [], assignments: [], answers: [] },
    ),
  );
  return ok({ results: rows.sort(newestFirst) });
};
