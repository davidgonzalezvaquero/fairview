import type { Assignment, IsoDateTime, Participant } from '../../shared/types';
import type { CollaborationSignal } from './entities';

export interface IdProvider {
  newId(): string;
}

export interface AssignPeersInput {
  readonly reviewId: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly participants: readonly Participant[];
}

export interface AssignmentRepository {
  replaceAssignments(reviewId: string, assignments: readonly Assignment[]): Promise<void>;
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

/** Read-only view of collaboration signals inside the period under review. */
export interface TeamworkGraphGateway {
  findCollaborators(input: FindCollaboratorsInput): Promise<readonly CollaborationSignal[]>;
}
