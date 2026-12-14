import type { IsoDateTime } from '../../../shared/types';
import {
  SAMPLE_ALL_TEAMS_QUARTERS,
  SAMPLE_PERIOD_DAYS,
  SAMPLE_PERIOD_STRIDE_DAYS,
  SAMPLE_QUARTERLY_PERIODS,
} from '../sampleConstants';

export interface SampleSlot {
  readonly periodFrom: string;
  readonly periodTo: string;
  /** Teams of the review of this slot, in the order of choice; empty: no team for it. */
  readonly teamIds: readonly string[];
  /** The previous calendar year. */
  readonly annual?: true;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of a day `days` after `from` (a `YYYY-MM-DD` day or an ISO date time), in UTC. */
export const dayOffset = (from: string, days: number): string =>
  new Date(Date.parse(from) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * The Closed periods of one set (D-07, 2026-12-14), most recent period end first: 7 quarterly
 * ones going back from today (`periodTo(k) = today - 91 k`) and the previous calendar year.
 * The year has only the annual teams (the first chosen one by default, see `pickAnnualTeams`); the 4 current quarters have every team; the older
 * ones every other team (none when only one team is chosen).
 */
export const planSampleCalendar = (
  now: IsoDateTime,
  teamIds: readonly string[],
  annualTeamIds: readonly string[] = teamIds.slice(0, 1),
): readonly SampleSlot[] => {
  const otherTeamIds = teamIds.filter((teamId) => !annualTeamIds.includes(teamId));
  const today = dayOffset(now, 0);
  const year = Number(today.slice(0, 4)) - 1;
  const quarters = Array.from({ length: SAMPLE_QUARTERLY_PERIODS }, (_, k): SampleSlot => {
    const periodTo = dayOffset(today, -SAMPLE_PERIOD_STRIDE_DAYS * k);
    return {
      periodFrom: dayOffset(periodTo, -SAMPLE_PERIOD_DAYS),
      periodTo,
      teamIds: k < SAMPLE_ALL_TEAMS_QUARTERS ? [...teamIds] : otherTeamIds,
    };
  });
  const annual: SampleSlot = {
    periodFrom: `${year}-01-01`,
    periodTo: `${year}-12-31`,
    teamIds: [...annualTeamIds],
    annual: true,
  };
  // Same order as `Insights across reviews` (period end, then period start), newest first.
  return [...quarters, annual].sort(
    (left, right) =>
      right.periodTo.localeCompare(left.periodTo) ||
      right.periodFrom.localeCompare(left.periodFrom),
  );
};

/**
 * Teams of the annual review: the first chosen team when it can fill a review alone; else the
 * smallest one that can, which leaves most people for the older quarters; else the largest ones
 * until `minimum` people. In the order of choice.
 */
export const pickAnnualTeams = (
  teamIds: readonly string[],
  peopleOf: (teamId: string) => number,
  minimum: number,
): readonly string[] => {
  const first = teamIds[0];
  if (first !== undefined && peopleOf(first) >= minimum) return [first];
  const bySize = [...teamIds].sort((left, right) => peopleOf(left) - peopleOf(right));
  const alone = bySize.find((teamId) => peopleOf(teamId) >= minimum);
  if (alone !== undefined) return [alone];
  const picked = new Set<string>();
  let people = 0;
  for (const teamId of bySize.reverse()) {
    if (people >= minimum) break;
    picked.add(teamId);
    people += peopleOf(teamId);
  }
  return teamIds.filter((teamId) => picked.has(teamId));
};
