import { sortReviews } from '../../../review/domain/services/listReviews';
import type { TeamReviewStatus, TeamReviewView } from '../../../shared/types';
import type { InsightReviewRepository } from '../ports';

/**
 * Launched reviews where the viewer manages at least one participant, also for an HR
 * admin. Same order as the Reviews list. A view carries no participant data (D-03).
 */
export const listTeamReviews = async (
  input: { readonly actorAccountId: string },
  dependencies: { readonly reviews: Pick<InsightReviewRepository, 'listReviewsManagedBy'> },
): Promise<readonly TeamReviewView[]> => {
  const managed = await dependencies.reviews.listReviewsManagedBy(input.actorAccountId);
  return sortReviews(managed).flatMap((review) =>
    review.status === 'DRAFT'
      ? []
      : [
          {
            id: review.id,
            name: review.name,
            periodFrom: review.periodFrom,
            periodTo: review.periodTo,
            status: review.status satisfies TeamReviewStatus,
          },
        ],
  );
};
