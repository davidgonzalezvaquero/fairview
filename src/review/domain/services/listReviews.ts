import type { Review, ReviewStatus, ReviewSummaryView } from '../../../shared/types';
import type { ListReviewsQuery, ReviewRepository, ReviewSummaryBuilder } from '../ports';

const STATUS_ORDER: Readonly<Record<ReviewStatus, number>> = {
  DRAFT: 0,
  OPEN: 1,
  CLOSED: 2,
};

/** Draft → Open → Closed; inside each group, newest period first. */
export const sortReviews = (reviews: readonly Review[]): readonly Review[] =>
  [...reviews].sort((left, right) => {
    const statusDiff = STATUS_ORDER[left.status] - STATUS_ORDER[right.status];
    if (statusDiff !== 0) return statusDiff;
    return right.periodFrom.localeCompare(left.periodFrom);
  });

export interface ListReviewsDependencies {
  readonly repository: ReviewRepository;
  readonly views: ReviewSummaryBuilder;
}

export const listReviews = async (
  query: Pick<ListReviewsQuery, 'status'> | undefined,
  dependencies: ListReviewsDependencies,
): Promise<readonly ReviewSummaryView[]> => {
  // D-07: HR sees sample reviews in the list (the UI labels them).
  const reviews = sortReviews(
    await dependencies.repository.listReviews({ status: query?.status, samples: { kind: 'ALL' } }),
  );
  return dependencies.views.buildSummaries(reviews);
};
