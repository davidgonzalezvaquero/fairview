import { jiraUserProfileReader } from '../../participant/infrastructure/jiraUserProfileReader';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import type { ParticipantAvatarReader } from '../domain/ports';

/** Photos of the stored participants, in one bulk Jira lookup as the current user. */
export const jiraParticipantAvatarReader: ParticipantAvatarReader = {
  async listAvatarUrls(reviewId: string): Promise<ReadonlyMap<string, string>> {
    const participants = await sqlParticipantRepository.listParticipants(reviewId);
    const profiles = await jiraUserProfileReader.listProfiles(
      participants.map((participant) => participant.accountId),
    );
    return new Map(
      [...profiles].flatMap(([accountId, profile]) =>
        profile.avatarUrl ? [[accountId, profile.avatarUrl] as const] : [],
      ),
    );
  },
};
