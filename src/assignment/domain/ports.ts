import type { Assignment, AssignmentStatus, IsoDateTime, Participant } from '../../shared/types';
import type { CollaborationSignal } from './entities';

export interface IdProvider {
  newId(): string;
}

/** Unpredictable randomness: Peer labels must never be reproducible (D-12). */
export interface RandomSource {
  /** Uniform integer in [0, maxExclusive). */
  nextInt(maxExclusive: number): number;
}

export interface AssignPeersInput {
  readonly reviewId: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly participants: readonly Participant[];
}

export interface AssignmentRepository {
  replaceAssignments(reviewId: string, assignments: readonly Assignment[]): Promise<void>;
  /** Reviewee ids that have a Self assignment. Internal only. */
  listSelfRevieweeIds(reviewId: string): Promise<readonly string[]>;
  /** Reviewee ids whose self-review is submitted. Internal only. */
  listSubmittedSelfRevieweeIds(reviewId: string): Promise<readonly string[]>;
  /** Status of each active Self assignment by reviewee id. Internal only. */
  listSelfStatuses(reviewId: string): Promise<ReadonlyMap<string, AssignmentStatus>>;
  findAssignment(id: string): Promise<Assignment | null>;
  listActivePeers(reviewId: string): Promise<readonly Assignment[]>;
  removePeer(id: string): Promise<void>;
}

export interface FindCollaboratorsInput {
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly revieweeId: string;
  readonly candidateIds: readonly string[];
}

/**
 * Read-only collaboration signals inside the period under review (D-10, see
 * docs/DECISIONS.md): Confluence CQL for pages, curated Teamwork Graph queries for
 * work items, comments and goals, all as the current user. Goals have no period filter.
 * Returns at most one signal per candidate, never the reviewee, and may omit
 * candidates with no signals. Rejects on failure instead of returning zeros.
 */
export interface CollaborationSignalsGateway {
  findCollaborators(input: FindCollaboratorsInput): Promise<readonly CollaborationSignal[]>;
}

/** Former name, still used by FV-1 callers. */
export type TeamworkGraphGateway = CollaborationSignalsGateway;
