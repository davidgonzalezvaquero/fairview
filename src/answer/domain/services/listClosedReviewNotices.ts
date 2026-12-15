import type { ClosedReviewNoticeView } from '../../../shared/types';
import type { PendingWorkRepository } from '../ports';

/**
 * Reviews that closed with evaluations left unsubmitted that the actor was not told about yet.
 * Nothing about answers or other people travels here, only the review name.
 */
export const listClosedReviewNotices = async (
  input: { readonly actorAccountId: string },
  dependencies: { readonly pendingWork: PendingWorkRepository },
): Promise<readonly ClosedReviewNoticeView[]> =>
  dependencies.pendingWork.listUndismissedClosedReviews(input.actorAccountId);
