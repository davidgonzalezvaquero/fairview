import type { SampleCommentTheme } from './sampleStories';
import type { CommentTemplates } from './commentTemplates';

// TODO(D-07): draft texts, NOT approved. The user reviews them on `david-dev`. See docs/DECISIONS.md.
// `{issue}` is `KEY title`. They never name a person (D-03) and no AI writes them.

export type ThemePolarity = 'IMPROVEMENT' | 'STRENGTH';

export interface ThemeTemplates extends CommentTemplates {
  readonly polarity: ThemePolarity;
}

export const COMMENT_THEMES: Readonly<Record<SampleCommentTheme, ThemeTemplates>> = {
  FOLLOW_UP: {
    polarity: 'IMPROVEMENT',
    withEvidence: ['Follow-up on {issue} slipped and open items were left waiting.'],
    withoutEvidence: ['Follow-up on open items often slipped this period.'],
  },
  HANDOVERS: {
    polarity: 'IMPROVEMENT',
    withEvidence: ['The handover of {issue} was unclear and led to rework.'],
    withoutEvidence: ['Unclear handovers led to rework.'],
  },
  UNBLOCKING: {
    polarity: 'STRENGTH',
    withEvidence: ['Proactively helped teammates unblock {issue}.'],
    withoutEvidence: ['Proactively helps teammates unblock their tasks.'],
  },
  COMMUNICATION: {
    polarity: 'STRENGTH',
    withEvidence: ['Shared progress on {issue} early and kept the team informed.'],
    withoutEvidence: ['Communicates progress early and keeps the team informed.'],
  },
};

/** An improvement theme goes with a rating of 2 or less, a strength one with 4 or more; a 3 never uses a theme. */
export const themeFitsRating = (polarity: ThemePolarity, rating: number): boolean =>
  polarity === 'IMPROVEMENT' ? rating <= 2 : rating >= 4;
