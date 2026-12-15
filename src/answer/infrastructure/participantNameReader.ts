import { jiraUserNameReader } from '../../participant/infrastructure/jiraUserNameReader';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import type { ParticipantNameReader } from '../domain/ports';

/**
 * Names of the stored participants, read from Jira. A participant Jira does not
 * return is left out of the map: an accountId is never used as a name (D-03).
 */
export const participantNameReader: ParticipantNameReader = {
  async listDisplayNames(reviewId: string): Promise<ReadonlyMap<string, string>> {
    const participants = await sqlParticipantRepository.listParticipants(reviewId);
    return jiraUserNameReader.listDisplayNames(
      participants.map((participant) => participant.accountId),
    );
  },
};
