import type { PendingWorkRepository } from '../ports';

/** The number on the Pending reviews menu entry: self and peer tasks in Open reviews. */
export const countMyPendingReviews = async (
  input: { readonly actorAccountId: string },
  dependencies: { readonly pendingWork: PendingWorkRepository },
): Promise<number> => dependencies.pendingWork.countPending(input.actorAccountId);
