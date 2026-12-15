import type { CompetencyPairView, Question, ReviewInsightData } from '../entities';
import { averageOf } from './calculateScores';
import { groupAnswersByPerson } from './groupAnswersByPerson';
import { groupQuestionsByCompetency } from './groupQuestionsByCompetency';
import { MIN_PEOPLE } from '../thresholds';

/**
 * Self vs peers by competency of the selection, all its questions pooled (R10). The caller
 * guarantees at least `MIN_PEOPLE` selected users; peers also need that many users with visible
 * peer data, as everywhere else (D-03).
 */
export const buildCompetencyPairs = (input: {
  readonly data: ReviewInsightData;
  readonly personIds: readonly string[];
  readonly questions: readonly Question[];
}): readonly CompetencyPairView[] => {
  const groupOf = groupAnswersByPerson(input.data);
  const groups = [...new Set(input.personIds)].map(groupOf);
  const selfAnswers = groups.flatMap((group) => group.selfAnswers);
  const eligible = groups.filter((group) => group.peerEligible);
  const peerAnswers =
    eligible.length >= MIN_PEOPLE ? eligible.flatMap((group) => group.peerAnswers) : null;
  const ratingsOf = (answers: typeof selfAnswers, questionIds: ReadonlySet<string>): number[] =>
    answers.filter((answer) => questionIds.has(answer.questionId)).map((answer) => answer.rating);

  return groupQuestionsByCompetency(input.questions).map((group) => ({
    key: group.key,
    competency: group.competency,
    selfAverage: averageOf(ratingsOf(selfAnswers, group.questionIds)),
    peersAverage:
      peerAnswers === null ? null : averageOf(ratingsOf(peerAnswers, group.questionIds)),
  }));
};
