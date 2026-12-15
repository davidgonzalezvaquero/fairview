import type { Review } from '../entities';
import type { ParticipantListReader } from '../ports';

/** `My results` shows only CLOSED reviews in which the actor is a participant. */
export const isMyClosedReview = async (
  review: Review,
  actorAccountId: string,
  participants: ParticipantListReader,
): Promise<boolean> => {
  if (review.status !== 'CLOSED') return false;
  const list = await participants.listParticipants(review.id);
  return list.some((participant) => participant.accountId === actorAccountId);
};
