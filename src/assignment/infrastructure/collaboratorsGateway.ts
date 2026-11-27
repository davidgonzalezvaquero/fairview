import type { CollaborationSignal } from '../domain/entities';
import type { TeamworkGraphGateway } from '../domain/ports';

/**
 * TODO(D-10): the persisted Teamwork Graph query that returns collaboration
 * counts is not registered yet. FV-1 assigns peers from the selected Jira
 * Teams using the same-team fallback; FV-2 will wire the scored signals.
 */
export const teamworkGraphCollaboratorsGateway: TeamworkGraphGateway = {
  async findCollaborators(): Promise<readonly CollaborationSignal[]> {
    return [];
  },
};
