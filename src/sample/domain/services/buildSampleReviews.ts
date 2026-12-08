import type { IdProvider } from '../../../assignment/domain/ports';
import { QUESTION_TEMPLATE } from '../../../review/domain/entities';
import type { IsoDateTime, Question, Review } from '../../../shared/types';
import {
  SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_AGO,
  SAMPLE_CLOSED_WINDOW_OPENS_DAYS_AGO,
  SAMPLE_OPEN_WINDOW_DAYS,
  SAMPLE_PERIOD_DAYS,
} from '../sampleConstants';

export interface SampleReviews {
  readonly closed: Review;
  readonly open: Review;
  /** Questions of both reviews. */
  readonly questions: readonly Question[];
}

const DAY_MS = 24 * 60 * 60 * 1000;

const dayOffset = (now: IsoDateTime, days: number): string =>
  new Date(Date.parse(now) + days * DAY_MS).toISOString().slice(0, 10);

/** The two reviews of one set. Manager and answers are not part of them. */
export const buildSampleReviews = (
  input: {
    readonly actorAccountId: string;
    readonly teamId: string;
    readonly teamName: string;
    readonly now: IsoDateTime;
  },
  ids: IdProvider,
): SampleReviews => {
  const { actorAccountId, teamId, teamName, now } = input;
  const periodFrom = dayOffset(now, -SAMPLE_PERIOD_DAYS);
  const periodTo = dayOffset(now, 0);
  const base = { periodFrom, periodTo, teamIds: [teamId], createdBy: actorAccountId, isSample: true };
  const closedOpens = dayOffset(now, -SAMPLE_CLOSED_WINDOW_OPENS_DAYS_AGO);
  const closed: Review = {
    ...base,
    id: ids.newId(),
    name: `Sample – ${teamName} – Last quarter`,
    status: 'CLOSED',
    windowOpens: closedOpens,
    windowCloses: dayOffset(now, -SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_AGO),
    launchedAt: closedOpens,
    // Now, so the hourly sweep of recently closed reviews retries its summaries.
    closedAt: now,
  };
  const open: Review = {
    ...base,
    id: ids.newId(),
    name: `Sample – ${teamName} – In progress`,
    status: 'OPEN',
    windowOpens: periodTo,
    windowCloses: dayOffset(now, SAMPLE_OPEN_WINDOW_DAYS),
    launchedAt: now,
  };
  const questions = [closed, open].flatMap((review) =>
    QUESTION_TEMPLATE.map((template, index): Question => ({
      id: ids.newId(),
      reviewId: review.id,
      order: index + 1,
      title: template.title,
      ...(template.helpText ? { helpText: template.helpText } : {}),
      competency: template.competency,
      scaleMin: 1,
      scaleMax: 5,
    })),
  );
  return { closed, open, questions };
};
