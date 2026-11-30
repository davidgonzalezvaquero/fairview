import type { Assignment, InsightAnswer, ReviewInsightData } from '../entities';
import { listPeerEligibleReviewees } from './listPeerEligibleReviewees';

export interface PersonAnswerGroup {
  readonly selfSubmitted: boolean;
  /** Empty until the self-review is submitted. */
  readonly selfAnswers: readonly InsightAnswer[];
  readonly peerEligible: boolean;
  /** Empty unless the person is eligible, so no caller can use hidden peer data. */
  readonly peerAnswers: readonly InsightAnswer[];
}

/** The usable answers of each reviewee. Keys are accountIds: backend only (D-03). */
export const groupAnswersByPerson = (
  data: ReviewInsightData,
): ((revieweeId: string) => PersonAnswerGroup) => {
  const eligible = listPeerEligibleReviewees(data.assignments);
  const answersByAssignment = new Map<string, InsightAnswer[]>();
  for (const answer of data.answers) {
    const list = answersByAssignment.get(answer.assignmentId) ?? [];
    list.push(answer);
    answersByAssignment.set(answer.assignmentId, list);
  }
  const submittedByReviewee = new Map<string, Assignment[]>();
  for (const assignment of data.assignments) {
    if (assignment.removedAt || assignment.status !== 'SUBMITTED') continue;
    const list = submittedByReviewee.get(assignment.revieweeId) ?? [];
    list.push(assignment);
    submittedByReviewee.set(assignment.revieweeId, list);
  }

  return (revieweeId) => {
    const submitted = submittedByReviewee.get(revieweeId) ?? [];
    const answersOf = (type: Assignment['type']): readonly InsightAnswer[] =>
      submitted
        .filter((assignment) => assignment.type === type)
        .flatMap((assignment) => answersByAssignment.get(assignment.id) ?? []);
    const peerEligible = eligible.has(revieweeId);
    return {
      selfSubmitted: submitted.some((assignment) => assignment.type === 'SELF'),
      selfAnswers: answersOf('SELF'),
      peerEligible,
      peerAnswers: peerEligible ? answersOf('PEER') : [],
    };
  };
};
