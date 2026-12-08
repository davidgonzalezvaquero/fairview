import type {
  GapDirection,
  InsightKpisView,
  PersonRatingRowView,
  Rating,
  RatingDistributionView,
  Result,
} from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Assignment, ReviewInsightData, ReviewInsightsView } from '../entities';
import { buildGapReading, buildHiddenPeople } from './buildGapReading';
import {
  averageOf,
  differenceOf,
  evidencePercentageOf,
  meanGapOf,
  percentageOf,
} from './calculateScores';
import { groupAnswersByPerson, type PersonAnswerGroup } from './groupAnswersByPerson';

const MIN_PEOPLE = 3;
const RATINGS: readonly Rating[] = [1, 2, 3, 4, 5];

export interface AggregateReviewInput {
  readonly data: ReviewInsightData;
  /** accountIds of the selection (scope and filters already applied). */
  readonly personIds: readonly string[];
  readonly names: ReadonlyMap<string, string>;
  readonly teamNames: ReadonlyMap<string, string>;
  readonly personKeys: ReadonlyMap<string, string>;
}

interface PersonScores {
  readonly row: PersonRatingRowView;
  readonly group: PersonAnswerGroup;
}

const ratingsOf = (answers: PersonAnswerGroup['peerAnswers']): readonly number[] =>
  answers.map((answer) => answer.rating);

const buildRow = (
  accountId: string,
  group: PersonAnswerGroup,
  input: AggregateReviewInput,
): PersonRatingRowView | undefined => {
  const displayName = input.names.get(accountId)?.trim();
  const personKey = input.personKeys.get(accountId);
  // The accountId is never a fallback for a missing name (D-03): the caller fails instead.
  if (!displayName || !personKey) return undefined;
  const teamId = input.data.participants.find((p) => p.accountId === accountId)?.teamId;
  const selfAverage = averageOf(ratingsOf(group.selfAnswers));
  const peersAverage = averageOf(ratingsOf(group.peerAnswers));
  return {
    personKey,
    displayName,
    teamName: teamId === undefined ? undefined : input.teamNames.get(teamId),
    selfAverage,
    peersHidden: !group.peerEligible,
    peersAverage,
    gap: differenceOf(selfAverage, peersAverage),
    evidencePercentage: evidencePercentageOf(group.peerAnswers),
  };
};

export const directionOf = (value: number | null): GapDirection | null => {
  if (value === null) return null;
  if (value === 0) return 'EQUAL';
  return value > 0 ? 'SELF_HIGHER' : 'PEERS_HIGHER';
};

const buildKpis = (
  assignments: readonly Assignment[],
  people: readonly PersonScores[],
): InsightKpisView => {
  const active = assignments.filter((assignment) => !assignment.removedAt);
  const isSubmitted = (assignment: Assignment): boolean => assignment.status === 'SUBMITTED';
  const peers = active.filter((assignment) => assignment.type === 'PEER');
  const submittedPeers = peers.filter(isSubmitted).length;
  const submitted = active.filter(isSubmitted).length;
  const counts: InsightKpisView = {
    completion: {
      percentage: percentageOf(submitted, active.length),
      submitted,
      expected: active.length,
    },
    peerReviewsSubmitted: {
      submitted: submittedPeers,
      expected: peers.length,
      notSubmitted: peers.length - submittedPeers,
    },
  };

  const eligible = people.filter(({ group }) => group.peerEligible);
  if (eligible.length < MIN_PEOPLE) return counts;
  const answers = eligible.flatMap(({ group }) => group.peerAnswers);
  const value = meanGapOf(eligible.map(({ row }) => row.gap));
  return {
    ...counts,
    ratingsWithEvidence: {
      percentage: evidencePercentageOf(answers),
      extremePercentage: evidencePercentageOf(
        answers.filter((answer) => answer.rating === 1 || answer.rating === 5),
      ),
    },
    selfPeersGap: {
      value,
      direction: directionOf(value),
      reading: buildGapReading(value, directionOf(value)),
    },
  };
};

const buildDistribution = (people: readonly PersonScores[]): RatingDistributionView | undefined => {
  // Rounds the one-decimal value of the `Peers avg` column, so equal cells share a bucket.
  const rounded = people.flatMap(({ row }) =>
    row.peersAverage === null ? [] : [Math.round(row.peersAverage)],
  );
  if (rounded.length < MIN_PEOPLE) return undefined;
  return {
    peopleCount: rounded.length,
    buckets: RATINGS.map((rating) => ({
      rating,
      count: rounded.filter((value) => value === rating).length,
    })),
  };
};

export type ReviewAggregates = Pick<
  ReviewInsightsView,
  'aggregatesHidden' | 'kpis' | 'people' | 'distribution' | 'hiddenPeople'
>;

/**
 * Rows, KPIs and distribution of the selection. Pure; every threshold is decided here.
 * Fails when a selected person has no name or key, rather than showing an accountId.
 */
export const aggregateReview = (input: AggregateReviewInput): Result<ReviewAggregates> => {
  const groupOf = groupAnswersByPerson(input.data);
  const selected = new Set(input.personIds);
  const scores: PersonScores[] = [];
  for (const accountId of selected) {
    const group = groupOf(accountId);
    const row = buildRow(accountId, group, input);
    if (!row) return err('INTERNAL_ERROR', 'Unable to load participant names');
    scores.push({ group, row });
  }
  // By name, never by rating. Not by team: team names come from Teamwork Graph and are
  // missing when it fails, so the table and the answers pager would disagree on the order.
  const people = scores
    .map(({ row }) => row)
    .sort(
      (left, right) =>
        left.displayName.localeCompare(right.displayName) ||
        left.personKey.localeCompare(right.personKey),
    );
  if (selected.size < MIN_PEOPLE) return ok({ aggregatesHidden: true, people });
  return ok({
    aggregatesHidden: false,
    people,
    kpis: buildKpis(
      input.data.assignments.filter((assignment) => selected.has(assignment.revieweeId)),
      scores,
    ),
    distribution: buildDistribution(scores),
    hiddenPeople: buildHiddenPeople(people.filter((row) => row.peersHidden).length),
  });
};
