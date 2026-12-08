import { ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { GetMyResultsResponse, MyResultRowView, Review } from '../entities';
import type { InsightDataReader, InsightReviewRepository, ParticipantListReader } from '../ports';
import { averageOf, evidencePercentageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';
import { isMyClosedReview } from './isMyClosedReview';

export interface GetMyResultsDependencies {
  readonly reviews: InsightReviewRepository;
  readonly participants: ParticipantListReader;
  readonly data: Pick<InsightDataReader, 'loadReviewData'>;
}

const newestFirst = (left: MyResultRowView, right: MyResultRowView): number =>
  right.periodTo.localeCompare(left.periodTo) || left.reviewName.localeCompare(right.reviewName);

const toRow = async (
  review: Review,
  actorAccountId: string,
  data: GetMyResultsDependencies['data'],
): Promise<MyResultRowView> => {
  const group = groupAnswersByPerson(await data.loadReviewData(review.id))(actorAccountId);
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

/** The actor's own results. `actorAccountId` comes from the backend context only. */
export const getMyResults = async (
  input: { readonly actorAccountId: string },
  dependencies: GetMyResultsDependencies,
): Promise<Result<GetMyResultsResponse>> => {
  const { actorAccountId } = input;
  const closed = await dependencies.reviews.listReviewsByStatus('CLOSED', {
    kind: 'OWNED_BY',
    accountId: actorAccountId,
  });
  const rows = await Promise.all(
    closed.map(async (review): Promise<readonly MyResultRowView[]> => {
      const mine = await isMyClosedReview(review, actorAccountId, dependencies.participants);
      return mine ? [await toRow(review, actorAccountId, dependencies.data)] : [];
    }),
  );
  return ok({ results: rows.flat().sort(newestFirst) });
};
