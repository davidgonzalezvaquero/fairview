import type {
  Review,
  ReviewCompletionView,
  ReviewDetailView,
  ReviewSummaryView,
} from '../../shared/types';
import type {
  ReviewCompletionRepository,
  ReviewPeopleRepository,
  ReviewRepository,
  ReviewSummaryBuilder,
} from '../domain/ports';

export interface ReviewViewDependencies {
  readonly reviews: ReviewRepository;
  readonly completion: ReviewCompletionRepository;
  readonly people: ReviewPeopleRepository;
}

const buildCompletion = async (
  review: Review,
  completion: ReviewCompletionRepository,
): Promise<ReviewCompletionView> => {
  const [submitted, expected, submittedSelf, expectedSelf, submittedPeers, expectedPeers] =
    await Promise.all([
      completion.countSubmitted(review.id),
      completion.countExpected(review.id),
      completion.countSubmittedByType(review.id, 'SELF'),
      completion.countExpectedByType(review.id, 'SELF'),
      completion.countSubmittedByType(review.id, 'PEER'),
      completion.countExpectedByType(review.id, 'PEER'),
    ]);
  return {
    submitted,
    expected,
    submittedSelf,
    expectedSelf,
    submittedPeers,
    expectedPeers,
    percentage: review.status === 'DRAFT' || expected === 0 ? null : Math.round((submitted / expected) * 100),
  };
};

/** The only place where internal accountIds are removed from review views (D-03). */
export const createReviewViewBuilder = (
  dependencies: ReviewViewDependencies,
): ReviewSummaryBuilder => ({
  async buildSummary(review: Review): Promise<ReviewSummaryView> {
    const [people, completion] = await Promise.all([
      dependencies.people.listPeople(review.id),
      buildCompletion(review, dependencies.completion),
    ]);
    return { ...review, peopleCount: people.length, completion };
  },

  async buildDetail(review: Review): Promise<ReviewDetailView> {
    const [questions, people, completion] = await Promise.all([
      dependencies.reviews.listQuestions(review.id),
      dependencies.people.listPeople(review.id),
      buildCompletion(review, dependencies.completion),
    ]);
    return {
      ...review,
      questions,
      people: people.map((person) => ({
        displayName: person.displayName,
        managerName: person.managerDisplayName,
        peers: person.peers.map((peer) => ({
          assignmentId: peer.assignmentId,
          displayName: peer.displayName,
          // D-03: the reason can hint at the author, so it is only sent while Draft.
          ...(review.status === 'DRAFT' && peer.reason ? { reason: peer.reason } : {}),
        })),
      })),
      completion,
    };
  },
});
