/**
 * Stories of the sample data (D-07 point 15): a plan in memory that exists only while `Add`
 * runs. It is never stored, never sent in a DTO and never logged (D-03). Every number below is
 * invented and can be tuned; the rules (1 or 5 only with evidence, the AI never rates, no names
 * in comments) are applied afterwards by `pickSampleRating` and `buildSampleAnswers`.
 */

export type SamplePersonStory =
  | 'ORDINARY'
  | 'RECOVERS_AFTER_DIP'
  | 'INFLATED_SELF_CLOSES'
  | 'STEADY_STRONG'
  | 'NEW_JOINER'
  | 'UNDERRATES_SELF'
  | 'PEERS_DISAGREE';

export type SampleCommentTheme = 'FOLLOW_UP' | 'HANDOVERS' | 'UNBLOCKING' | 'COMMUNICATION';

/** One period of one person. Index `k` of the list = period (0 most recent). */
export interface SamplePeriodPlan {
  /** False before the person joined: not a participant, no assignments, no answers in that review. */
  readonly present: boolean;
  /** Points added to the draw of the ratings the person RECEIVES from peers (depends on the reviewee, never on the reviewer). */
  readonly peerShift: number;
  /** Points added to the draw of the Self rating. Absent: the chance of the period (`selfLiftPercent`) as usual. */
  readonly selfShift?: number;
  /** The 3 peers of each question are spread out (PEERS_DISAGREE). */
  readonly wide: boolean;
  /** Preferred comment theme, followed with `SAMPLE_THEME_SHARE_PERCENT`. */
  readonly theme?: SampleCommentTheme;
}

export interface SamplePersonPlan {
  readonly accountId: string;
  readonly teamId: string;
  readonly story: SamplePersonStory;
  /** Length `SAMPLE_CLOSED_REVIEWS`. */
  readonly periods: readonly SamplePeriodPlan[];
  /** Set by the project decline: answers cite an issue of this project when they can. */
  readonly projectKeyByPeriod?: readonly (string | undefined)[];
}

/** Stories that are given to some people of a set. `ORDINARY` is what the rest have. */
export const SAMPLE_STORIES: readonly Exclude<SamplePersonStory, 'ORDINARY'>[] = [
  'RECOVERS_AFTER_DIP',
  'INFLATED_SELF_CLOSES',
  'STEADY_STRONG',
  'UNDERRATES_SELF',
  'PEERS_DISAGREE',
  'NEW_JOINER',
];

/** `slots = clamp(floor(N / 2), 2, 6)` people with a story. */
export const SAMPLE_MIN_STORY_SLOTS = 2;
export const SAMPLE_MAX_STORY_SLOTS = 6;

/** A new joiner needs a team of this many people (the rest keep at least 4 in the old reviews). */
export const SAMPLE_NEW_JOINER_MIN_TEAM_SIZE = 5;

/** At most one new joiner per this many people of a set. */
export const SAMPLE_NEW_JOINER_PER_PEOPLE = 4;

/** Chance (percent) per person and period that an ORDINARY person gets the COMMUNICATION theme. */
export const SAMPLE_ORDINARY_THEME_PERCENT = 25;

/** Index = slot: 0 most recent. One value per `SAMPLE_CLOSED_REVIEWS`. */
export type PerPeriod = readonly number[];

/** Peer shift of RECOVERS_AFTER_DIP by the period `T` of the dip (1 or 2). */
export const RECOVERS_PEER_SHIFT: Readonly<Record<1 | 2, PerPeriod>> = {
  1: [0.2, -1.4, 0, 0, 0, 0, 0, 0],
  2: [0.4, -0.4, -1.4, 0, 0, 0, 0, 0],
};

export const INFLATED_PEER_SHIFT: PerPeriod = [0, -0.2, -0.3, -0.3, -0.3, -0.3, -0.3, -0.3];
export const INFLATED_SELF_SHIFT: PerPeriod = [0.4, 0.9, 1.3, 1.6, 1.7, 1.8, 1.9, 2];

export const STEADY_PEER_SHIFT = 0.7;
export const STEADY_SELF_SHIFT = 0.5;

export const UNDERRATES_PEER_SHIFT: PerPeriod = [0.4, 0.4, 0.3, 0.3, 0.3, 0.3, 0.3, 0.3];
export const UNDERRATES_SELF_SHIFT: PerPeriod = [-0.1, -0.6, -1.0, -1.3, -1.4, -1.5, -1.6, -1.7];

export const DISAGREE_SELF_SHIFT = 0.3;

export const NEW_JOINER_SELF_SHIFT = 0.3;
/** Peer shift of the new joiner by the first period `J` in which they are present (0 or 1). */
export const NEW_JOINER_PEER_SHIFT: Readonly<Record<0 | 1, PerPeriod>> = {
  0: [-0.4, 0, 0, 0, 0, 0, 0, 0],
  1: [0.1, -0.4, 0, 0, 0, 0, 0, 0],
};

/** Team dip: the whole team goes down at `kd` (1 or 2) and is half back the period after. */
export const TEAM_DIP_SHIFT_AT_DIP = -1.2;
export const TEAM_DIP_SHIFT_AFTER = -0.4;

/** Project decline: people who worked on the project in k0 (and k1). */
export const PROJECT_DECLINE_SHIFT_K0 = -1.1;
export const PROJECT_DECLINE_SHIFT_K1 = -0.4;
/** The project must be shared by at least this many people and at most this percent of the set. */
export const PROJECT_DECLINE_MIN_PEOPLE = 3;
export const PROJECT_DECLINE_MAX_PERCENT = 70;
