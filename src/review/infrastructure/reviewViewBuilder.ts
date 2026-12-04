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
import { buildPeopleSummary } from '../domain/services/buildPeopleSummary';
import { buildPersonPeers } from '../domain/services/buildPersonPeers';
import { reviewDateFlags } from '../domain/services/reviewDateFlags';

export interface ReviewViewDependencies {
  readonly reviews: ReviewRepository;
  readonly counts: ReviewCountsRepository;
  readonly people: ReviewPeopleRepository;
  /** The opaque person key of Draft views (D-03: never an accountId). */
  readonly keys: PersonKeyProvider;
  /** ISO instant used for the early launch/close flags. Defaults to the current time. */
  readonly now?: () => string;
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

const toBaseView = (review: Review, now: string): ReviewBaseView => {
  const view = { ...review };
  Reflect.deleteProperty(view, 'createdBy');
  return { ...view, ...reviewDateFlags(review, now) };
};

/** The only place where internal accountIds are removed from review views (D-03). */
export const createReviewViewBuilder = (
  dependencies: ReviewViewDependencies,
): ReviewSummaryBuilder => {
  const now = (): string => dependencies.now?.() ?? new Date().toISOString();
  return {
    async buildSummaries(reviews: readonly Review[]): Promise<readonly ReviewSummaryView[]> {
      const counts = await dependencies.counts.countByReview(reviews.map((review) => review.id));
      return reviews.map((review) => {
        const reviewCounts = counts.get(review.id) ?? ZERO_COUNTS;
        return {
          ...toBaseView(review, now()),
          peopleCount: reviewCounts.peopleCount,
          completion: toCompletion(review, reviewCounts),
        };
      });
    },

    async buildDetail(review: Review): Promise<ReviewDetailView> {
      const [questions, participants, completion] = await Promise.all([
        dependencies.reviews.listQuestions(review.id),
        dependencies.people.listPeople(review.id),
        dependencies.counts
          .countByReview([review.id])
          .then((counts) => toCompletion(review, counts.get(review.id) ?? ZERO_COUNTS)),
      ]);
      const people = participants.map((person) => ({
        displayName: person.displayName,
        ...(person.avatarUrl ? { avatarUrl: person.avatarUrl } : {}),
        ...(review.status === 'DRAFT'
          ? { personKey: dependencies.keys.keyFor(review.id, person.accountId) }
          : {}),
        managerName: person.managerDisplayName,
        ...buildPersonPeers(review.status, person.peers, person.selfReviewStatus),
      }));
      return {
        ...toBaseView(review, now()),
        questions,
        people,
        peopleSummary: buildPeopleSummary(people),
        completion,
      };
    },
  };
};
