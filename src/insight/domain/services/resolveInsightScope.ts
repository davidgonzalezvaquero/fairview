import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { InsightScope, InsightViewer, Participant } from '../entities';

/** HR admin sees everything; a manager only the participants who report to them (D-04). */
export const resolveInsightScope = (
  viewer: InsightViewer,
  participants: readonly Participant[],
): Result<InsightScope> => {
  if (viewer.isHrAdmin) return ok({ kind: 'ALL' });
  const accountIds = new Set(
    participants
      .filter((participant) => participant.managerAccountId === viewer.actorAccountId)
      .map((participant) => participant.accountId),
  );
  return accountIds.size === 0
    ? err('FORBIDDEN', 'You do not have access to these insights')
    : ok({ kind: 'TEAM', accountIds });
};
