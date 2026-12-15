import type { Question, ReviewInsightData } from '../entities';
import type { PeerComment } from '../ports';
import { anonymizePeerAnswers } from './anonymizePeerAnswers';

/** Peer comments about one person, by label. Empty without 3 of 3 submitted (D-03). */
export const listPeerComments = (
  data: ReviewInsightData,
  questions: readonly Question[],
  revieweeId: string,
): readonly PeerComment[] => {
  const anonymized = anonymizePeerAnswers({
    assignments: data.assignments.filter((a) => a.revieweeId === revieweeId),
    answers: data.answers,
  });
  if (anonymized.hidden) return [];
  const competencies = new Map(questions.map((q) => [q.id, q.competency]));
  return anonymized.peers.flatMap(({ label, answers }) =>
    answers.flatMap(({ questionId, comment }) => {
      const competency = competencies.get(questionId);
      const text = comment?.trim();
      return competency !== undefined && text ? [{ label, competency, text }] : [];
    }),
  );
};
