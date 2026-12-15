import type { Evidence } from '../../../evidence/domain/entities';
import type { PersonQuestionAnswersView } from '../../../shared/types';
import type { PersonAnswersView, PersonSummary, Question, ReviewInsightData } from '../entities';
import { anonymizePeerAnswers } from './anonymizePeerAnswers';
import { averageOf, differenceOf, evidencePercentageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';

/**
 * The `View answers` panel, built field by field (D-03). Evidence items are attached only
 * to the answers of the self-review; peers get a count. Nothing peer without 3 of 3.
 */
export const buildPersonAnswers = (input: {
  readonly data: ReviewInsightData;
  readonly questions: readonly Question[];
  readonly revieweeId: string;
  readonly personKey: string;
  readonly displayName: string;
  readonly teamName?: string;
  readonly selfEvidence: readonly Evidence[];
  readonly summary: PersonSummary | null;
}): PersonAnswersView => {
  const group = groupAnswersByPerson(input.data)(input.revieweeId);
  const assignments = input.data.assignments.filter((a) => a.revieweeId === input.revieweeId);
  const anonymized = anonymizePeerAnswers({ assignments, answers: input.data.answers });
  const peers = anonymized.hidden ? [] : anonymized.peers;
  const selfAverage = averageOf(group.selfAnswers.map((answer) => answer.rating));
  const peersAverage = averageOf(group.peerAnswers.map((answer) => answer.rating));

  const questions = [...input.questions]
    .sort((left, right) => left.order - right.order)
    .map((question): PersonQuestionAnswersView => {
      const self = group.selfAnswers.find((answer) => answer.questionId === question.id);
      const peerAnswers = peers.flatMap(({ label, answers }) =>
        answers
          .filter((answer) => answer.questionId === question.id)
          .map((answer) => ({ ...answer, label })),
      );
      return {
        questionId: question.id,
        order: question.order,
        title: question.title,
        competency: question.competency,
        selfRating: self?.rating ?? null,
        selfComment: self?.comment,
        selfEvidence: input.selfEvidence
          .filter((item) => item.answerId === self?.id)
          .map(({ type, externalId, title, url }) => ({ type, externalId, title, url })),
        peersAverage: averageOf(peerAnswers.map((answer) => answer.rating)),
        peers: peerAnswers.map(({ label, rating, comment }) => ({ label, rating, comment })),
        peerAnswersWithEvidence: group.peerEligible
          ? peerAnswers.filter((answer) => answer.hasEvidence).length
          : null,
      };
    });

  const summary = group.peerEligible ? input.summary : null;
  return {
    personKey: input.personKey,
    displayName: input.displayName,
    teamName: input.teamName,
    selfSubmitted: group.selfSubmitted,
    peersSubmitted: assignments.filter(
      (a) => a.type === 'PEER' && !a.removedAt && a.status === 'SUBMITTED',
    ).length,
    peersHidden: !group.peerEligible,
    selfAverage,
    peersAverage,
    gap: differenceOf(selfAverage, peersAverage),
    evidencePercentage: evidencePercentageOf(group.peerAnswers),
    questions,
    summary: summary
      ? {
          strengths: summary.strengths,
          whereToGrow: summary.whereToGrow,
          context: summary.context,
          generatedAt: summary.generatedAt,
        }
      : undefined,
  };
};
