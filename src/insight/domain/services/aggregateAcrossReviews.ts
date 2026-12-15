import { collapseCompetency, competencyKey } from '../../../shared/competency';
import { describeReviewPeriods, labelReviewPeriods } from '../../../shared/labelReviewPeriods';
import type { PeriodKpiView, RelativeHeatCellView } from '../../../shared/types';
import type {
  CompetencyTrendRowView,
  CrossPeriodInsightsView,
  CrossPeriodKpisView,
  InsightAnswer,
  PeriodSlice,
  TeamTrendRowView,
} from '../entities';
import { directionOf } from './aggregateReview';
import {
  averageOf,
  differenceOf,
  evidencePercentageOf,
  meanGapOf,
  percentageOf,
} from './calculateScores';
import { groupAnswersByPerson, type PersonAnswerGroup } from './groupAnswersByPerson';
import { referenceAverageOf, relativeCellOf } from './relativeHeat';
import { MIN_PEOPLE } from '../thresholds';

/** The figures of ONE review. Nothing here is pooled with another review (D-18). */
interface PeriodFigures {
  readonly peerAverage: number | null;
  readonly companyAverage: number | null;
  readonly evidence: number | null;
  readonly completion: number | null;
  readonly gap: number | null;
  /** By competency key. */
  readonly competencies: ReadonlyMap<string, number | null>;
  /** Self average of the same people, by competency key. */
  readonly selfCompetencies: ReadonlyMap<string, number | null>;
  /** By teamId. */
  readonly teams: ReadonlyMap<string, RelativeHeatCellView | null>;
}

const EMPTY_FIGURES: PeriodFigures = {
  peerAverage: null,
  companyAverage: null,
  evidence: null,
  completion: null,
  gap: null,
  competencies: new Map(),
  selfCompetencies: new Map(),
  teams: new Map(),
};

const ratingsOf = (answers: readonly InsightAnswer[]): readonly number[] =>
  answers.map((answer) => answer.rating);

/** Peer answers of the eligible people, or none when fewer than 3 are eligible (D-03). */
const visiblePeerAnswers = (groups: readonly PersonAnswerGroup[]): readonly InsightAnswer[] => {
  const eligible = groups.filter((group) => group.peerEligible);
  return eligible.length < MIN_PEOPLE ? [] : eligible.flatMap((group) => group.peerAnswers);
};

/** Self answers of eligible people with a submitted self-review; none under 3 such people (D-03). */
const visibleSelfAnswers = (groups: readonly PersonAnswerGroup[]): readonly InsightAnswer[] => {
  const withSelf = groups.filter((group) => group.peerEligible && group.selfSubmitted);
  return withSelf.length < MIN_PEOPLE ? [] : withSelf.flatMap((group) => group.selfAnswers);
};

const gapOf = (groups: readonly PersonAnswerGroup[]): number | null => {
  const gaps = groups
    .filter((group) => group.peerEligible)
    .flatMap((group) => {
      const gap = differenceOf(
        averageOf(ratingsOf(group.selfAnswers)),
        averageOf(ratingsOf(group.peerAnswers)),
      );
      return gap === null ? [] : [gap];
    });
  return gaps.length < MIN_PEOPLE ? null : meanGapOf(gaps);
};

/**
 * Company reference of the team cells: every eligible person of the review, whoever looks. Null
 * if only 1 or 2 eligible people are outside the viewer's scope, as their average could be
 * worked out from it (D-15). The viewer does not count: they know their own average. Only this
 * number leaves the people outside the scope.
 */
const companyAverageOf = (
  slice: PeriodSlice,
  groupOf: (accountId: string) => PersonAnswerGroup,
  viewerId: string | undefined,
): number | null => {
  const inScope = new Set(slice.scopePersonIds);
  const everyone = [...new Set(slice.data.participants.map((p) => p.accountId))];
  const outside = everyone.filter(
    (id) => id !== viewerId && !inScope.has(id) && groupOf(id).peerEligible,
  ).length;
  if (outside > 0 && outside < MIN_PEOPLE) return null;
  return referenceAverageOf(visiblePeerAnswers(everyone.map(groupOf)));
};

const figuresOf = (slice: PeriodSlice, viewerId: string | undefined): PeriodFigures => {
  const selected = new Set(slice.personIds);
  if (selected.size < MIN_PEOPLE) return EMPTY_FIGURES;
  const groupOf = groupAnswersByPerson(slice.data);
  const groups = [...selected].map(groupOf);
  const answers = visiblePeerAnswers(groups);
  const active = slice.data.assignments.filter((a) => selected.has(a.revieweeId) && !a.removedAt);

  const keyOfQuestion = new Map(slice.questions.map((q) => [q.id, competencyKey(q.competency)]));
  const competencies = new Map(
    [...new Set(keyOfQuestion.values())].map((key) => [
      key,
      averageOf(ratingsOf(answers.filter((a) => keyOfQuestion.get(a.questionId) === key))),
    ]),
  );

  const selfAnswers = visibleSelfAnswers(groups);
  const selfCompetencies = new Map(
    [...new Set(keyOfQuestion.values())].map((key) => [
      key,
      averageOf(ratingsOf(selfAnswers.filter((a) => keyOfQuestion.get(a.questionId) === key))),
    ]),
  );

  const members = new Map<string, Set<string>>();
  for (const { accountId, teamId } of slice.data.participants) {
    if (!selected.has(accountId)) continue;
    members.set(teamId, (members.get(teamId) ?? new Set<string>()).add(accountId));
  }
  // Reference of THIS review only, never narrowed by scope or team filter (R7).
  const reference = companyAverageOf(slice, groupOf, viewerId);
  const teams = new Map(
    [...members].map(([teamId, ids]) => [
      teamId,
      relativeCellOf(visiblePeerAnswers([...ids].map(groupOf)), reference),
    ]),
  );

  return {
    peerAverage: averageOf(ratingsOf(answers)),
    companyAverage: reference,
    evidence: evidencePercentageOf(answers),
    completion: percentageOf(active.filter((a) => a.status === 'SUBMITTED').length, active.length),
    gap: gapOf(groups),
    competencies,
    selfCompetencies,
    teams,
  };
};

/** Latest review shown against the one before it, on already rounded values. */
const kpiOf = (
  figures: readonly PeriodFigures[],
  pick: (figures: PeriodFigures) => number | null,
): PeriodKpiView => {
  const latest = figures[figures.length - 1];
  const previous = figures[figures.length - 2];
  const value = latest ? pick(latest) : null;
  return {
    value,
    change: differenceOf(value, previous ? pick(previous) : null),
    history: figures.map(pick),
  };
};

const kpisOf = (
  figures: readonly PeriodFigures[],
  compareTeam: boolean,
): CrossPeriodKpisView | undefined => {
  const latest = figures[figures.length - 1];
  if (!latest) return undefined;
  return {
    teamAverage: compareTeam ? kpiOf(figures, (f) => f.peerAverage) : undefined,
    companyAverage: kpiOf(figures, (f) => f.companyAverage),
    ratingsWithEvidence: kpiOf(figures, (f) => f.evidence),
    completion: kpiOf(figures, (f) => f.completion),
    selfPeersGap: {
      ...kpiOf(figures, (f) => f.gap),
      direction: directionOf(latest.gap),
    },
  };
};

const competencyRows = (
  slices: readonly PeriodSlice[],
  figures: readonly PeriodFigures[],
): readonly CompetencyTrendRowView[] => {
  // Slices are oldest first, so the label of the most recent review is the one that stays.
  const labels = new Map(
    slices.flatMap((slice) =>
      slice.questions.map(
        (q) => [competencyKey(q.competency), collapseCompetency(q.competency)] as const,
      ),
    ),
  );
  return [...labels]
    .map(([key, competency]): CompetencyTrendRowView => {
      const values = figures.map((f) => f.competencies.get(key) ?? null);
      return {
        competency,
        values,
        selfValues: figures.map((f) => f.selfCompetencies.get(key) ?? null),
        // Latest against the one before it, as the KPIs do. Hidden on either side: null.
        change: differenceOf(values[values.length - 1] ?? null, values[values.length - 2] ?? null),
      };
    })
    .sort((left, right) => left.competency.localeCompare(right.competency));
};

/** Teams without a readable name have no row. Sorted by name, never by value. */
const teamRows = (
  slices: readonly PeriodSlice[],
  figures: readonly PeriodFigures[],
  teamNames: ReadonlyMap<string, string>,
  teamId: string | undefined,
): readonly TeamTrendRowView[] => {
  const present = slices.flatMap((slice) => {
    const selected = new Set(slice.personIds);
    return slice.data.participants.filter((p) => selected.has(p.accountId)).map((p) => p.teamId);
  });
  return [...new Set(present)]
    .filter((id) => teamId === undefined || id === teamId)
    .flatMap((id): TeamTrendRowView[] => {
      const teamName = teamNames.get(id)?.trim();
      return teamName
        ? [{ teamId: id, teamName, cells: figures.map((f) => f.teams.get(id) ?? null) }]
        : [];
    })
    .sort(
      (left, right) =>
        left.teamName.localeCompare(right.teamName) || left.teamId.localeCompare(right.teamId),
    );
};

/** One column per review, oldest first. Pure; every threshold is decided here (D-18). */
export const aggregateAcrossReviews = (input: {
  readonly slices: readonly PeriodSlice[];
  readonly teamNames: ReadonlyMap<string, string>;
  readonly teamId?: string;
  /** accountId of who looks, for the anonymity guard of the company reference. */
  readonly viewerId?: string;
  /** False for an HR admin looking at everybody: there is no team to set against the company. */
  readonly compareTeam?: boolean;
}): Pick<
  CrossPeriodInsightsView,
  'reviews' | 'periodsText' | 'includesSampleData' | 'kpis' | 'competencies' | 'teams'
> => {
  const { slices, teamNames, teamId, viewerId, compareTeam = true } = input;
  const figures = slices.map((slice) => figuresOf(slice, viewerId));
  // Labels depend only on the reviews shown (after the range and team filters).
  const labels = labelReviewPeriods(slices.map(({ review }) => review));
  return {
    reviews: slices.map(({ review }, index) => ({
      reviewId: review.id,
      reviewName: review.name,
      periodFrom: review.periodFrom,
      periodTo: review.periodTo,
      periodLabel: labels[index]?.label ?? '',
      periodShortLabel: labels[index]?.shortLabel ?? '',
    })),
    periodsText: describeReviewPeriods(labels.map((item) => item.label)),
    includesSampleData: slices.some(({ review }) => review.isSample === true),
    kpis: kpisOf(figures, compareTeam),
    competencies: competencyRows(slices, figures),
    teams: teamRows(slices, figures, teamNames, teamId),
  };
};
