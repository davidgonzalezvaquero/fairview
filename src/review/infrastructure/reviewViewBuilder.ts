import type { PersonKeyProvider } from '../../insight/domain/ports';
import type {
  Review,
  ReviewBaseView,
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
import { buildPersonPeers } from '../domain/services/buildPersonPeers';

export interface ReviewViewDependencies {
  readonly reviews: ReviewRepository;
  readonly completion: ReviewCompletionRepository;
  readonly people: ReviewPeopleRepository;
  /** The opaque person key of Draft views (D-03: never an accountId). */
  readonly keys: PersonKeyProvider;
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
    percentage:
      review.status === 'DRAFT' || expected === 0 ? null : Math.round((submitted / expected) * 100),
  };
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
  async buildSummary(review: Review): Promise<ReviewSummaryView> {
    const [peopleCount, completion] = await Promise.all([
      dependencies.people.countPeople(review.id),
      buildCompletion(review, dependencies.completion),
    ]);
    return { ...toBaseView(review), peopleCount, completion };
  },

  async buildDetail(review: Review): Promise<ReviewDetailView> {
    const [questions, people, completion] = await Promise.all([
      dependencies.reviews.listQuestions(review.id),
      dependencies.people.listPeople(review.id),
      buildCompletion(review, dependencies.completion),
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
