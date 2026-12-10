import type { IdProvider } from '../../../assignment/domain/ports';
import { QUESTION_TEMPLATE } from '../../../review/domain/entities';
import type { IsoDateTime, Question, Review, ReviewQuestionInput } from '../../../shared/types';
import {
  SAMPLE_CLOSED_REVIEWS,
  SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_BEFORE_END,
  SAMPLE_CLOSED_WINDOW_OPENS_DAYS_BEFORE_END,
  SAMPLE_OPEN_WINDOW_DAYS,
  SAMPLE_PERIOD_DAYS,
  SAMPLE_PERIOD_STRIDE_DAYS,
} from '../sampleConstants';
import { formatClosedSampleNames, OPEN_SAMPLE_NAME } from './formatSampleReviewName';

export interface SampleReviews {
  /** The Closed reviews, index `k` = period `k`: 0 is the most recent. */
  readonly closed: readonly Review[];
  readonly open: Review;
  /** Questions of every review. */
  readonly questions: readonly Question[];
}

/** Appended after the template so two questions share one competency and insights pool them. */
const EXTRA_SAMPLE_QUESTION: ReviewQuestionInput = {
  title: "Gives useful and timely feedback on others' work.",
  helpText: 'Think about reviews, comments and pages others asked them to look at.',
  competency: 'Collaboration',
};

const SAMPLE_QUESTIONS: readonly ReviewQuestionInput[] = [
  ...QUESTION_TEMPLATE,
  EXTRA_SAMPLE_QUESTION,
];

const DAY_MS = 24 * 60 * 60 * 1000;

/** `YYYY-MM-DD` of a day `days` after `from` (a `YYYY-MM-DD` day or an ISO date time), in UTC. */
const dayOffset = (from: string, days: number): string =>
  new Date(Date.parse(from) + days * DAY_MS).toISOString().slice(0, 10);

/**
 * The reviews of one set: four Closed ones, one per consecutive period of 90 days going back
 * from today (`periodTo(k) = today - 91 k`, so no day is shared), and the Open one of today.
 * Manager and answers are not part of them.
 *
 * A Closed review is told apart from the Open one by its window, which opens before the period
 * ends; the Open one opens the day it ends. See `isBornClosedSample` in `insight`.
 */
export const buildSampleReviews = (
  input: {
    readonly actorAccountId: string;
    /** Every chosen team, in the order of choice. */
    readonly teamIds: readonly string[];
    readonly now: IsoDateTime;
  },
  ids: IdProvider,
): SampleReviews => {
  const { actorAccountId, teamIds, now } = input;
  const today = dayOffset(now, 0);
  const base = { teamIds: [...teamIds], createdBy: actorAccountId, isSample: true };

  const periods = Array.from({ length: SAMPLE_CLOSED_REVIEWS }, (_, k) => {
    const periodTo = dayOffset(today, -SAMPLE_PERIOD_STRIDE_DAYS * k);
    return { periodFrom: dayOffset(periodTo, -SAMPLE_PERIOD_DAYS), periodTo };
  });
  const names = formatClosedSampleNames(periods);
  const closed = periods.map(({ periodFrom, periodTo }, k): Review => {
    const windowOpens = dayOffset(periodTo, -SAMPLE_CLOSED_WINDOW_OPENS_DAYS_BEFORE_END);
    return {
      ...base,
      id: ids.newId(),
      name: names[k] as string,
      status: 'CLOSED',
      periodFrom,
      periodTo,
      windowOpens,
      windowCloses: dayOffset(periodTo, -SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_BEFORE_END),
      launchedAt: windowOpens,
      // Now, so the hourly sweep of recently closed reviews retries their summaries.
      closedAt: now,
    };
  });

  const open: Review = {
    ...base,
    id: ids.newId(),
    name: OPEN_SAMPLE_NAME,
    status: 'OPEN',
    periodFrom: dayOffset(today, -SAMPLE_PERIOD_DAYS),
    periodTo: today,
    windowOpens: today,
    windowCloses: dayOffset(today, SAMPLE_OPEN_WINDOW_DAYS),
    launchedAt: now,
  };

  const questions = [...closed, open].flatMap((review) =>
    SAMPLE_QUESTIONS.map((template, index): Question => ({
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
