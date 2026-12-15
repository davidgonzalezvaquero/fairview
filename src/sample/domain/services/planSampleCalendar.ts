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
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of a day `days` after `from` (a `YYYY-MM-DD` day or an ISO date time), in UTC. */
export const dayOffset = (from: string, days: number): string =>
  new Date(Date.parse(from) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * The Closed periods of one set (D-07), most recent first: 7 quarterly ones going back from
 * today (`periodTo(k) = today - 91 k`). The 4 current quarters have every team; the older ones
 * every team but the first (none when only one team is chosen). No annual review (2026-12-15).
 */
export const planSampleCalendar = (
  now: IsoDateTime,
  teamIds: readonly string[],
): readonly SampleSlot[] => {
  const today = dayOffset(now, 0);
  return Array.from({ length: SAMPLE_QUARTERLY_PERIODS }, (_, k): SampleSlot => {
    const periodTo = dayOffset(today, -SAMPLE_PERIOD_STRIDE_DAYS * k);
    return {
      periodFrom: dayOffset(periodTo, -SAMPLE_PERIOD_DAYS),
      periodTo,
      teamIds: k < SAMPLE_ALL_TEAMS_QUARTERS ? [...teamIds] : teamIds.slice(1),
    };
  });
};
