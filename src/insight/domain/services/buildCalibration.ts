import type { CalibrationGroupView, ReviewInsightData, ReviewerCalibrationView } from '../entities';
import { averageOf, evidencePercentageOf, meanOf, toOneDecimal } from './calculateScores';
import { listPeerEligibleReviewees } from './listPeerEligibleReviewees';

const MIN_REVIEWERS = 3;

/**
 * Peer ratings given, grouped by the reviewers' team (D-14). No reviewer is ever listed.
 * Only answers about eligible people count, and a reviewer counts only if they have some.
 * Complementary suppression: any group, or the reviewers left out, with 1 or 2 hides all.
 */
export const buildCalibration = (input: {
  readonly data: ReviewInsightData;
  readonly teamNames: ReadonlyMap<string, string>;
}): ReviewerCalibrationView => {
  const { participants, assignments, answers } = input.data;
  const eligible = listPeerEligibleReviewees(assignments);
  const peers = assignments.filter((a) => a.type === 'PEER' && !a.removedAt);
  const reviewerByAssignment = new Map(
    peers.filter((a) => eligible.has(a.revieweeId)).map((a) => [a.id, a.reviewerId]),
  );
  const teamOf = new Map(participants.map((p) => [p.accountId, p.teamId]));
  const given = answers.flatMap((answer) => {
    const reviewerId = reviewerByAssignment.get(answer.assignmentId);
    if (reviewerId === undefined) return [];
    const teamId = teamOf.get(reviewerId);
    // Reviewers without a visible team name stay in the remainder.
    const group = teamId !== undefined && input.teamNames.has(teamId) ? teamId : undefined;
    return [{ reviewerId, group, rating: answer.rating, hasEvidence: answer.hasEvidence }];
  });

  const reviewersIn = (group: string | undefined): number =>
    new Set(given.filter((i) => i.group === group).map((i) => i.reviewerId)).size;
  const teamIds = [...new Set(given.flatMap((item) => item.group ?? []))];
  const remainder = reviewersIn(undefined);
  if (
    (remainder > 0 && remainder < MIN_REVIEWERS) ||
    teamIds.some((teamId) => reviewersIn(teamId) < MIN_REVIEWERS)
  ) {
    return { groups: [] };
  }

  const groups = teamIds.map((teamId): CalibrationGroupView => {
    const own = given.filter((item) => item.group === teamId);
    const ownRatings = own.map((item) => item.rating);
    const ownMean = meanOf(ownRatings);
    const restMean = meanOf(
      given.filter((item) => item.group !== teamId).map((item) => item.rating),
    );
    const assigned = peers.filter((a) => teamOf.get(a.reviewerId) === teamId);
    return {
      groupName: input.teamNames.get(teamId) ?? '',
      reviewers: reviewersIn(teamId),
      reviewsSubmitted: assigned.filter((a) => a.status === 'SUBMITTED').length,
      reviewsExpected: assigned.length,
      averageGiven: averageOf(ownRatings),
      vsOtherReviewers:
        ownMean === null || restMean === null ? null : toOneDecimal(ownMean - restMean),
      evidencePercentage: evidencePercentageOf(own),
    };
  });
  return { groups: groups.sort((left, right) => left.groupName.localeCompare(right.groupName)) };
};
