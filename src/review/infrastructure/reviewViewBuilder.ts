import type { PersonKeyProvider } from '../../insight/domain/ports';
import type {
  Review,
  ReviewBaseView,
  ReviewCompletionView,
  ReviewDetailView,
  ReviewSummaryView,
} from '../../shared/types';
import type {
  ReviewCounts,
  ReviewCountsRepository,
  ReviewPeopleRepository,
  ReviewRepository,
  ReviewSummaryBuilder,
} from '../domain/ports';
import { buildPersonPeers } from '../domain/services/buildPersonPeers';

export interface ReviewViewDependencies {
  readonly reviews: ReviewRepository;
  readonly counts: ReviewCountsRepository;
  readonly people: ReviewPeopleRepository;
  /** The opaque person key of Draft views (D-03: never an accountId). */
  readonly keys: PersonKeyProvider;
}

const toCompletion = (review: Review, counts: ReviewCounts): ReviewCompletionView => {
  const { submittedSelf, expectedSelf, submittedPeers, expectedPeers } = counts;
  const submitted = submittedSelf + submittedPeers;
  const expected = expectedSelf + expectedPeers;
  return {
    submitted,
    expected,
    submittedSelf,
    expectedSelf,
    submittedPeers,
    expectedPeers,
    percentage:
      review.status === 'DRAFT' || expected === 0 ? null : Math.round((submitted / expected) * 100),
  };
};

const ZERO_COUNTS: ReviewCounts = {
  peopleCount: 0,
  submittedSelf: 0,
  expectedSelf: 0,
  submittedPeers: 0,
  expectedPeers: 0,
};

const toBaseView = (review: Review): ReviewBaseView => {
  const view = { ...review };
  Reflect.deleteProperty(view, 'createdBy');
  return view;
};

/** The only place where internal accountIds are removed from review views (D-03). */
export const createReviewViewBuilder = (
  dependencies: ReviewViewDependencies,
): ReviewSummaryBuilder => ({
  async buildSummaries(reviews: readonly Review[]): Promise<readonly ReviewSummaryView[]> {
    const counts = await dependencies.counts.countByReview(reviews.map((review) => review.id));
    return reviews.map((review) => {
      const reviewCounts = counts.get(review.id) ?? ZERO_COUNTS;
      return {
        ...toBaseView(review),
        peopleCount: reviewCounts.peopleCount,
        completion: toCompletion(review, reviewCounts),
      };
    });
  },

  async buildDetail(review: Review): Promise<ReviewDetailView> {
    const [questions, people, completion] = await Promise.all([
      dependencies.reviews.listQuestions(review.id),
      dependencies.people.listPeople(review.id),
      dependencies.counts
        .countByReview([review.id])
        .then((counts) => toCompletion(review, counts.get(review.id) ?? ZERO_COUNTS)),
    ]);
    return {
      ...toBaseView(review),
      questions,
      people: people.map((person) => ({
        displayName: person.displayName,
        ...(review.status === 'DRAFT'
          ? { personKey: dependencies.keys.keyFor(review.id, person.accountId) }
          : {}),
        managerName: person.managerDisplayName,
        ...buildPersonPeers(review.status, person.peers, person.selfReviewSubmitted),
      })),
      completion,
    };
  },
});
