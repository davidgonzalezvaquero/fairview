import type { Rating } from '../../shared/types';

/** D-07: a team needs at least this many people to be offered. Calculated in the backend. */
export const SAMPLE_MIN_TEAM_SIZE = 4;

/** Period of both sample reviews: the last 90 days up to today (D-07). */
export const SAMPLE_PERIOD_DAYS = 90;

/** The Closed review's window sits inside the period and is already over. */
export const SAMPLE_CLOSED_WINDOW_OPENS_DAYS_AGO = 14;
export const SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_AGO = 7;

/** The Open review closes by itself this many days after loading (D-07). */
export const SAMPLE_OPEN_WINDOW_DAYS = 30;

/** Evidence searches run at most this many at a time. */
export const SAMPLE_EVIDENCE_CONCURRENCY = 8;
export const SAMPLE_EVIDENCE_LIMIT = 10;
export const SAMPLE_EVIDENCE_TIMEOUT_MS = 8000;

/** Most evidence items attached to one answer. */
export const SAMPLE_MAX_EVIDENCE_PER_ANSWER = 2;

export interface RatingWeight {
  readonly rating: Rating;
  /** Percent. The weights of a distribution add up to 100. */
  readonly weight: number;
}

/** Without evidence the person can only get 2 to 4 (user decision, 2026-12-08). */
export const RATING_WEIGHTS_WITHOUT_EVIDENCE: readonly RatingWeight[] = [
  { rating: 2, weight: 20 },
  { rating: 3, weight: 45 },
  { rating: 4, weight: 35 },
];

export const RATING_WEIGHTS_WITH_EVIDENCE: readonly RatingWeight[] = [
  { rating: 1, weight: 5 },
  { rating: 2, weight: 15 },
  { rating: 3, weight: 35 },
  { rating: 4, weight: 30 },
  { rating: 5, weight: 15 },
];

export const SAMPLE_ISSUE_MAX_LENGTH = 70;
