import type { Rating } from '../../shared/types';

/** D-07: a team needs at least this many people to be offered. Calculated in the backend. */
export const SAMPLE_MIN_TEAM_SIZE = 4;

/** Provisional until measured in `david-dev` (D-07): more people are cut, see `selectSamplePeople`. */
export const SAMPLE_MAX_PEOPLE = 12;

/** Closed sample reviews of one set: one per period, index 0 the most recent (D-07 point 14). */
export const SAMPLE_CLOSED_REVIEWS = 4;

/** `periodFrom = periodTo - 90 days`. */
export const SAMPLE_PERIOD_DAYS = 90;

/** `periodTo(k) = today - 91 * k`: periods are contiguous and share no day. */
export const SAMPLE_PERIOD_STRIDE_DAYS = 91;

/** The window of each Closed review sits inside its period and is already over. */
export const SAMPLE_CLOSED_WINDOW_OPENS_DAYS_BEFORE_END = 14;
export const SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_BEFORE_END = 7;

/** The Open review closes by itself this many days after loading (D-07). */
export const SAMPLE_OPEN_WINDOW_DAYS = 30;

/** Past this time `addSampleData` stops queueing summaries; the hourly sweep does the rest. */
export const SAMPLE_ENQUEUE_DEADLINE_MS = 20_000;

/** Evidence searches run at most this many at a time. */
export const SAMPLE_EVIDENCE_CONCURRENCY = 8;
/** Most evidence candidates kept per person and period. */
export const SAMPLE_EVIDENCE_LIMIT = 10;
/** Evidence is read once per person over the whole span, so that read keeps more candidates. */
export const SAMPLE_EVIDENCE_SPAN_LIMIT = 100;
export const SAMPLE_EVIDENCE_TIMEOUT_MS = 8000;

/** Most evidence items attached to one answer. */
export const SAMPLE_MAX_EVIDENCE_PER_ANSWER = 2;

export interface RatingWeight {
  readonly rating: Rating;
  /** Percent. The weights of a distribution add up to 100. */
  readonly weight: number;
}

/**
 * Made-up shape of the ratings of one period (plan 13.3). Every number is invented and can be
 * tuned. Without evidence only 2 to 4 are possible (user decision, 2026-12-08).
 */
export interface SamplePeriodProfile {
  readonly peerWithEvidence: readonly RatingWeight[];
  readonly peerWithoutEvidence: readonly RatingWeight[];
  /** Chance (percent) that the Self rating is one point above the drawn one. */
  readonly selfLiftPercent: number;
  /** Chance (percent) that a non-extreme answer of a person with evidence carries 1 to 2 items. */
  readonly evidenceAttachPercent: number;
}

const ratings = (first: Rating, values: readonly number[]): readonly RatingWeight[] =>
  values.map((weight, index) => ({ rating: (first + index) as Rating, weight }));

/** Index = period index `k` (0 = most recent): the average rises and the Self-Peers gap closes. */
export const SAMPLE_PERIOD_PROFILES: readonly SamplePeriodProfile[] = [
  {
    peerWithEvidence: ratings(1, [2, 8, 25, 40, 25]),
    peerWithoutEvidence: ratings(2, [10, 40, 50]),
    selfLiftPercent: 10,
    evidenceAttachPercent: 70,
  },
  {
    peerWithEvidence: ratings(1, [3, 14, 34, 36, 13]),
    peerWithoutEvidence: ratings(2, [15, 45, 40]),
    selfLiftPercent: 25,
    evidenceAttachPercent: 55,
  },
  {
    peerWithEvidence: ratings(1, [4, 17, 37, 31, 11]),
    peerWithoutEvidence: ratings(2, [20, 45, 35]),
    selfLiftPercent: 40,
    evidenceAttachPercent: 40,
  },
  {
    peerWithEvidence: ratings(1, [5, 20, 40, 25, 10]),
    peerWithoutEvidence: ratings(2, [25, 50, 25]),
    selfLiftPercent: 55,
    evidenceAttachPercent: 30,
  },
];

/** Added to the period index per competency order (1 to 5), then clamped to the profiles. */
export const SAMPLE_COMPETENCY_PERIOD_OFFSET: readonly number[] = [0, 0, 1, -1, 0];

export const SAMPLE_ISSUE_MAX_LENGTH = 70;
