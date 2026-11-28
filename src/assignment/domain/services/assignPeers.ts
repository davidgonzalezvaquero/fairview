import type { Assignment, PeerLabel, Participant } from '../../../shared/types';
import type { CollaborationSignal } from '../entities';
import type { AssignPeersInput, IdProvider, TeamworkGraphGateway } from '../ports';
import { describeCollaboration } from './describeCollaboration';
import { shuffleBySeed } from './shuffleBySeed';

export interface AssignPeersDependencies {
  readonly collaborators: TeamworkGraphGateway;
  readonly ids: IdProvider;
}

interface Candidate {
  readonly participant: Participant;
  readonly score: number;
  readonly reason: string;
}

const PEER_LIMIT = 3;
const FALLBACK_REASON = 'Same team';

export const collaborationScore = (signal: CollaborationSignal): number =>
  3 * signal.workItemsShared + signal.commentsCrossed + 2 * signal.pagesCoedited + 2 * signal.goalsShared;

const peerLabel = (index: number): PeerLabel => (['A', 'B', 'C'] as const)[index] ?? 'C';

/**
 * Assigns three peers using Teamwork Graph signals and the exact weights from
 * the functional definition. HR can later remove peers but cannot add them.
 */
export const assignPeers = async (
  input: AssignPeersInput,
  dependencies: AssignPeersDependencies,
): Promise<readonly Assignment[]> => {
  const signals = new Map<string, Map<string, CollaborationSignal>>();
  await Promise.all(
    input.participants.map(async (participant) => {
      const found = await dependencies.collaborators.findCollaborators({
        periodFrom: input.periodFrom,
        periodTo: input.periodTo,
        revieweeId: participant.accountId,
        candidateIds: input.participants.map((candidate) => candidate.accountId),
      });
      signals.set(
        participant.accountId,
        new Map(found.map((signal) => [signal.accountId, signal])),
      );
    }),
  );

  const reviewees = [...input.participants].sort((left, right) => {
    const leftTotal = [...(signals.get(left.accountId)?.values() ?? [])].reduce(
      (sum, signal) => sum + collaborationScore(signal),
      0,
    );
    const rightTotal = [...(signals.get(right.accountId)?.values() ?? [])].reduce(
      (sum, signal) => sum + collaborationScore(signal),
      0,
    );
    return rightTotal - leftTotal;
  });

  const load = new Map<string, number>();
  const assignments: Assignment[] = input.participants.map((participant) => ({
    id: dependencies.ids.newId(),
    reviewId: input.reviewId,
    revieweeId: participant.accountId,
    reviewerId: participant.accountId,
    type: 'SELF',
    status: 'NOT_STARTED',
  }));

  for (const reviewee of reviewees) {
    const candidates = input.participants.filter(
      (candidate) =>
        candidate.accountId !== reviewee.accountId &&
        candidate.accountId !== reviewee.managerAccountId,
    );
    const scored: Candidate[] = candidates
      .map((participant) => {
        const signal = signals.get(reviewee.accountId)?.get(participant.accountId);
        return {
          participant,
          score: signal ? collaborationScore(signal) : 0,
          reason: signal ? describeCollaboration(signal) : FALLBACK_REASON,
        };
      })
      .filter((candidate) => candidate.score > 0)
      .sort((left, right) => right.score - left.score);

    const chosen: Candidate[] = [];
    const take = (candidate: Candidate): void => {
      chosen.push(candidate);
      load.set(candidate.participant.accountId, (load.get(candidate.participant.accountId) ?? 0) + 1);
    };

    for (const candidate of scored) {
      if (chosen.length >= PEER_LIMIT) break;
      if ((load.get(candidate.participant.accountId) ?? 0) < PEER_LIMIT) {
        take(candidate);
      }
    }

    if (chosen.length < PEER_LIMIT) {
      const fallback = candidates
        .filter(
          (candidate) =>
            candidate.teamId === reviewee.teamId &&
            (load.get(candidate.accountId) ?? 0) < PEER_LIMIT &&
            !chosen.some((item) => item.participant.accountId === candidate.accountId),
        )
        .sort((left, right) => (load.get(left.accountId) ?? 0) - (load.get(right.accountId) ?? 0));
      for (const participant of fallback) {
        if (chosen.length >= PEER_LIMIT) break;
        take({ participant, score: 0, reason: FALLBACK_REASON });
      }
    }

    // D-03: labels must not reveal the score ranking, so the order is shuffled.
    const labelled = shuffleBySeed(
      [...chosen].sort((left, right) =>
        left.participant.accountId.localeCompare(right.participant.accountId),
      ),
      `${input.reviewId}${reviewee.accountId}`,
    );

    labelled.forEach((candidate, index) => {
      assignments.push({
        id: dependencies.ids.newId(),
        reviewId: input.reviewId,
        revieweeId: reviewee.accountId,
        reviewerId: candidate.participant.accountId,
        type: 'PEER',
        peerLabel: peerLabel(index),
        collaborationScore: candidate.score,
        reason: candidate.reason,
        status: 'NOT_STARTED',
      });
    });
  }

  return assignments;
};
