import type { IsoDateTime } from '../../shared/types';
import type { CollaborationSignal } from './entities';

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
