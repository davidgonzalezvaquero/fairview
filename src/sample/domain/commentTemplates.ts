import type { Rating } from '../../shared/types';

/**
 * Approved comment templates (D-07, user decision 2026-12-08). Made up, not an evaluation.
 * `{issue}` is `KEY title`, `{competency}` is lower case. They never name a person (D-03).
 */
export interface CommentTemplates {
  readonly withEvidence: readonly string[];
  readonly withoutEvidence: readonly string[];
}

export const COMMENT_TEMPLATES: Readonly<Record<Rating, CommentTemplates>> = {
  5: {
    withEvidence: [
      'Drove {issue} through to done and raised the bar for the team on {competency}.',
      '{issue} is a clear example of outstanding {competency}.',
    ],
    withoutEvidence: [],
  },
  4: {
    withEvidence: [
      'Solid {competency} on {issue}; delivered without needing reminders.',
      'Handled {issue} well and kept others in the loop.',
    ],
    withoutEvidence: ['Consistently strong {competency} this period.'],
  },
  3: {
    withEvidence: [
      'Did what was expected on {issue}.',
      '{issue} was delivered as planned; steady {competency}.',
    ],
    withoutEvidence: ['Meets expectations on {competency}.'],
  },
  2: {
    withEvidence: [
      '{issue} took longer than expected; more {competency} would help.',
      'Needed support to move {issue} forward.',
    ],
    withoutEvidence: ['Room to grow on {competency}; worth agreeing concrete goals.'],
  },
  1: {
    withEvidence: ['{issue} stalled for long periods; {competency} needs clear improvement.'],
    withoutEvidence: [],
  },
};
