import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { ParticipantNameReader } from '../domain/ports';

/**
 * Names come from the participants' Jira Teams. A participant the directory does
 * not return is left out of the map: an accountId is never used as a name (D-03).
 */
export const participantNameReader: ParticipantNameReader = {
  async listDisplayNames(reviewId: string): Promise<ReadonlyMap<string, string>> {
    const participants = await sqlParticipantRepository.listParticipants(reviewId);
    if (participants.length === 0) {
      return new Map();
    }
    const members = await teamworkGraphTeamDirectory.listTeamMembers(
      Array.from(new Set(participants.map((participant) => participant.teamId))),
    );
    const participantIds = new Set(participants.map((participant) => participant.accountId));
    return new Map(
      members
        .filter((member) => participantIds.has(member.accountId))
        .map((member) => [member.accountId, member.displayName]),
    );
  },
};
