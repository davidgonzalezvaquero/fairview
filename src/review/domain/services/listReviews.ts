import type { ReviewSummaryView } from '../../../shared/types';
import type { ListReviewsQuery, ReviewRepository, ReviewSummaryBuilder } from '../ports';
import { sortReviews } from '../sortReviews';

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
