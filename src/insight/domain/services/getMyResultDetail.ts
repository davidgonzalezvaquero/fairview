import { isReviewVisibleTo } from '../../../review/domain/services/isReviewVisibleTo';
import { err, ok } from '../../../shared/result';
import type { GetMyResultDetailRequest, Result } from '../../../shared/types';
import type { GetMyResultDetailResponse, MyResultQuestionView } from '../entities';
import type {
  InsightDataReader,
  InsightReviewRepository,
  ParticipantListReader,
  PersonSummaryRepository,
} from '../ports';
import { averageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';
import { isMyClosedReview } from './isMyClosedReview';

export interface GetMyResultDetailDependencies {
  readonly reviews: InsightReviewRepository;
  readonly participants: ParticipantListReader;
  readonly data: InsightDataReader;
  readonly summaries: Pick<PersonSummaryRepository, 'findSummary'>;
}

/** Built field by field: averages and counts only, nothing of a single peer (D-03). */
export const getMyResultDetail = async (
  input: GetMyResultDetailRequest & { readonly actorAccountId: string },
  dependencies: GetMyResultDetailDependencies,
): Promise<Result<GetMyResultDetailResponse>> => {
  const { actorAccountId } = input;
  const review = await dependencies.reviews.getReview(input.reviewId);
  // Unknown, not closed and somebody else's look the same.
  // A sample is visible only to whoever loaded it (D-07).
  const hiddenSample = review ? !isReviewVisibleTo(review, actorAccountId) : false;
  if (
    !review ||
    hiddenSample ||
    !(await isMyClosedReview(review, actorAccountId, dependencies.participants))
  ) {
    return err('NOT_FOUND', 'Results not found');
  }
  const data = await dependencies.data.loadReviewData(review.id);
  const group = groupAnswersByPerson(data)(actorAccountId);
  const selfItems = group.selfSubmitted
    ? (await dependencies.data.listSelfEvidence(review.id, actorAccountId)).length
    : 0;
  const peerItems = group.peerEligible
    ? await dependencies.data.countPeerEvidenceItems(review.id, actorAccountId)
    : 0;
  const summary = group.peerEligible
    ? await dependencies.summaries.findSummary(review.id, actorAccountId)
    : null;

  const questions = [...(await dependencies.reviews.listQuestions(review.id))]
    .sort((left, right) => left.order - right.order)
    .map((question): MyResultQuestionView => ({
      questionId: question.id,
      order: question.order,
      title: question.title,
      competency: question.competency,
      selfRating:
        group.selfAnswers.find((answer) => answer.questionId === question.id)?.rating ?? null,
      peersAverage: averageOf(
        group.peerAnswers
          .filter((answer) => answer.questionId === question.id)
          .map((answer) => answer.rating),
      ),
    }));

  return ok({
    reviewId: review.id,
    reviewName: review.name,
    periodFrom: review.periodFrom,
    periodTo: review.periodTo,
    selfAverage: averageOf(group.selfAnswers.map((answer) => answer.rating)),
    peersHidden: !group.peerEligible,
    peersAverage: averageOf(group.peerAnswers.map((answer) => answer.rating)),
    evidenceItems: selfItems + peerItems,
    questions,
    ...(review.isSample ? { isSample: true } : {}),
    summary: summary
      ? {
          strengths: summary.strengths,
          whereToGrow: summary.whereToGrow,
          // Built from project signals that include colleagues' ratings: HR only (D-19).
          context: '',
          generatedAt: summary.generatedAt,
        }
      : undefined,
  });
};
