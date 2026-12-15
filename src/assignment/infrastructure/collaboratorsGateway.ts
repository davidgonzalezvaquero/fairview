import type { CollaborationSignal } from '../domain/entities';
import type { CollaborationSignalsGateway, FindCollaboratorsInput } from '../domain/ports';
import { loadPagesByUser } from './confluenceSignals';
import { loadGoalsByUser } from './goalSignals';
import { loadIssueActivity, type IssueActivity } from './jiraSignals';
import { toPeriod, type Period } from '../../shared/infrastructure/queryPeriod';
import { SIGNAL_LIMITS } from './signalQuery';

interface Snapshot {
  readonly issues: readonly IssueActivity[];
  readonly pages: ReadonlyMap<string, ReadonlySet<string>>;
  readonly goals: ReadonlyMap<string, ReadonlySet<string>>;
}

const loadSnapshot = async (userIds: readonly string[], period: Period): Promise<Snapshot> => {
  const [issues, pages, goals] = await Promise.all([
    loadIssueActivity(userIds, period),
    loadPagesByUser(userIds, period),
    loadGoalsByUser(userIds),
  ]);
  return { issues, pages, goals };
};

/**
 * Peer assignment asks once per reviewee over the same users and period, all at
 * the same time. Only requests still in flight are shared: nothing is kept after
 * they settle, because the data depends on what the current user can see. For the same
 * reason each gateway has its own cache: one per request, never shared between users.
 */
const createSharedSnapshot = (): ((
  userIds: readonly string[],
  period: Period,
) => Promise<Snapshot>) => {
  const inFlight = new Map<string, Promise<Snapshot>>();
  return (userIds, period) => {
    const key = JSON.stringify([period.from, period.to, userIds]);
    const pending = inFlight.get(key);
    if (pending) return pending;
    const created = loadSnapshot(userIds, period).finally(() => inFlight.delete(key));
    inFlight.set(key, created);
    return created;
  };
};

const countShared = (
  byUser: ReadonlyMap<string, ReadonlySet<string>>,
  left: string,
  right: string,
): number => {
  const others = byUser.get(right);
  return [...(byUser.get(left) ?? [])].filter((id) => others?.has(id)).length;
};

const toSignal = (
  snapshot: Snapshot,
  revieweeId: string,
  candidateId: string,
): CollaborationSignal => {
  let workItemsShared = 0;
  let commentsCrossed = 0;
  for (const issue of snapshot.issues) {
    const hasReviewee = issue.participants.includes(revieweeId);
    const hasCandidate = issue.participants.includes(candidateId);
    const inPeriod =
      issue.datedInPeriod ||
      issue.commentAuthors.some((author) => author === revieweeId || author === candidateId);
    if (hasReviewee && hasCandidate && inPeriod) workItemsShared += 1;
    // A comment by one of them on a work item of the other, counted once.
    commentsCrossed += issue.commentAuthors.filter(
      (author) =>
        (author === candidateId && hasReviewee) || (author === revieweeId && hasCandidate),
    ).length;
  }
  return {
    accountId: candidateId,
    workItemsShared,
    commentsCrossed,
    pagesCoedited: countShared(snapshot.pages, revieweeId, candidateId),
    goalsShared: countShared(snapshot.goals, revieweeId, candidateId),
  };
};

const hasActivity = (signal: CollaborationSignal): boolean =>
  signal.workItemsShared + signal.commentsCrossed + signal.pagesCoedited + signal.goalsShared > 0;

export const createTeamworkGraphCollaboratorsGateway = (): CollaborationSignalsGateway => {
  const sharedSnapshot = createSharedSnapshot();
  return {
    async findCollaborators(
      input: FindCollaboratorsInput,
    ): Promise<readonly CollaborationSignal[]> {
      const candidates = [...new Set(input.candidateIds)].filter((id) => id !== input.revieweeId);
      if (candidates.length === 0) return [];

      const userIds = [...new Set([input.revieweeId, ...candidates])]
        .sort()
        .slice(0, SIGNAL_LIMITS.users);
      const snapshot = await sharedSnapshot(userIds, toPeriod(input.periodFrom, input.periodTo));

      return candidates
        .map((candidateId) => toSignal(snapshot, input.revieweeId, candidateId))
        .filter(hasActivity);
    },
  };
};
