import type { Rating } from '../../shared/types';

/** D-07: a team needs at least this many people to be offered. Calculated in the backend. */
export const SAMPLE_MIN_TEAM_SIZE = 4;

/** D-07 point 15: one Add uses at most this many real teams. */
export const SAMPLE_MAX_TEAMS = 5;

/**
 * Provisional until measured in `david-dev` (D-07): most people of the chosen teams in one set,
 * shared by all of them (more people are cut, see `selectSamplePeople`).
 */
export const SAMPLE_MAX_PEOPLE = 20;

/** Quarterly periods of one set, `k` = 0 (the one ending today) to 6. */
export const SAMPLE_QUARTERLY_PERIODS = 7;

/**
 * Slots of the Closed sample reviews: the quarters, slot 0 the most recent
 * (`planSampleCalendar`). Stories and evidence are indexed by slot; a slot whose teams are too
 * small gets no review. No annual review (2026-12-15).
 */
export const SAMPLE_CLOSED_REVIEWS = SAMPLE_QUARTERLY_PERIODS;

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

/** Most evidence candidates kept per person AND period: a period no longer competes with the others. */
export const SAMPLE_EVIDENCE_LIMIT = 10;
/** Deadline of the whole evidence phase. What is not read counts as no evidence. */
export const SAMPLE_EVIDENCE_PHASE_BUDGET_MS = 11_000;
/** People per JQL search: keeps the query short (two `in (...)` lists of quoted account ids). */
export const SAMPLE_JQL_ACCOUNTS_PER_QUERY = 25;
/** Issues per page of `POST /rest/api/3/search/jql` (comments are requested, so pages stay small). */
export const SAMPLE_JQL_PAGE_SIZE = 100;
/** Most issues read in all pages of all searches of one Add; the rest counts as no evidence. */
export const SAMPLE_JQL_MAX_ISSUES = 600;
/** Most issues kept per person: past it their older issues are ignored, so one very active person cannot starve the rest. */
export const SAMPLE_JQL_ISSUES_PER_PERSON = 60;
/** Jira calls (people filter pages, searches) in flight at a time. */
export const SAMPLE_JIRA_BATCH_CONCURRENCY = 4;

/**
 * Share (percent) of the assignments of a Closed review that end SUBMITTED, drawn per review.
 * Real 360 reviews are never at 100%: roughly 80 to 90% answer. Made-up, can be tuned.
 */
export const SAMPLE_COMPLETION_MIN_PERCENT = 80;
export const SAMPLE_COMPLETION_MAX_PERCENT = 92;
/** Most Self assignments left unsubmitted in a Closed review (percent of the Self ones). */
export const SAMPLE_MAX_SELF_UNSUBMITTED_PERCENT = 50;
/**
 * Most reviewed people who lose one peer answer in a Closed review (percent). With exactly 3
 * peers each, such a person has fewer than 3 answers, so their peer results stay hidden (D-03).
 */
export const SAMPLE_MAX_PEER_GAP_PERCENT = 25;

/** Chance (percent) that a comment follows the theme of the story when its polarity fits the rating. */
export const SAMPLE_THEME_SHARE_PERCENT = 55;
/** The total shift of a rating caused by stories is kept inside this range (points). */
export const SAMPLE_SHIFT_MIN = -2;
export const SAMPLE_SHIFT_MAX = 1.5;

/** Most evidence items attached to one answer. */
export const SAMPLE_MAX_EVIDENCE_PER_ANSWER = 2;

export interface RatingWeight {
  readonly rating: Rating;
  /** Percent. The weights of a distribution add up to 100. */
  readonly weight: number;
}

/**
 * Made-up shape of the ratings of one period (plan 13.3). Every number is invented and can be
 * tuned. Without evidence only 2 to 4 are possible (D-07).
 */
export interface SamplePeriodProfile {
  readonly peerWithEvidence: readonly RatingWeight[];
  readonly peerWithoutEvidence: readonly RatingWeight[];
  /** Chance (percent) that the Self rating is one point above the drawn one. */
  readonly selfLiftPercent: number;
  /**
   * Percent of the peer answers of a review that carry evidence (every 1 or 5 does); also the
   * chance of a non-extreme Self answer.
   */
  readonly evidenceSharePercent: number;
}

const ratings = (first: Rating, values: readonly number[]): readonly RatingWeight[] =>
  values.map((weight, index) => ({ rating: (first + index) as Rating, weight }));

/** Index 0 = the newest review, 7 = the oldest: the average rises and the Self-Peers gap closes. */
export const SAMPLE_PERIOD_PROFILES: readonly SamplePeriodProfile[] = [
  {
    peerWithEvidence: ratings(1, [2, 8, 25, 40, 25]),
    peerWithoutEvidence: ratings(2, [10, 40, 50]),
    selfLiftPercent: 10,
    evidenceSharePercent: 86,
  },
  {
    peerWithEvidence: ratings(1, [2, 10, 28, 39, 21]),
    peerWithoutEvidence: ratings(2, [13, 42, 45]),
    selfLiftPercent: 16,
    evidenceSharePercent: 80,
  },
  {
    peerWithEvidence: ratings(1, [3, 12, 31, 37, 17]),
    peerWithoutEvidence: ratings(2, [14, 44, 42]),
    selfLiftPercent: 22,
    evidenceSharePercent: 74,
  },
  {
    peerWithEvidence: ratings(1, [3, 14, 34, 36, 13]),
    peerWithoutEvidence: ratings(2, [15, 45, 40]),
    selfLiftPercent: 28,
    evidenceSharePercent: 68,
  },
  {
    peerWithEvidence: ratings(1, [4, 15, 36, 33, 12]),
    peerWithoutEvidence: ratings(2, [18, 45, 37]),
    selfLiftPercent: 34,
    evidenceSharePercent: 62,
  },
  {
    peerWithEvidence: ratings(1, [4, 17, 37, 31, 11]),
    peerWithoutEvidence: ratings(2, [20, 45, 35]),
    selfLiftPercent: 40,
    evidenceSharePercent: 56,
  },
  {
    peerWithEvidence: ratings(1, [5, 18, 39, 28, 10]),
    peerWithoutEvidence: ratings(2, [22, 48, 30]),
    selfLiftPercent: 48,
    evidenceSharePercent: 50,
  },
  {
    peerWithEvidence: ratings(1, [5, 20, 40, 25, 10]),
    peerWithoutEvidence: ratings(2, [25, 50, 25]),
    selfLiftPercent: 55,
    evidenceSharePercent: 45,
  },
];

/** Added to the period index per competency order (1 to 5), then clamped to the profiles. */
export const SAMPLE_COMPETENCY_PERIOD_OFFSET: readonly number[] = [0, 0, 1, -1, 0];

export const SAMPLE_ISSUE_MAX_LENGTH = 70;
