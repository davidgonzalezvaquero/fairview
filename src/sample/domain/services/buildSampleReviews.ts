import type { IdProvider } from '../../../assignment/domain/ports';
import { QUESTION_TEMPLATE } from '../../../review/domain/entities';
import type { IsoDateTime, Question, Review, ReviewQuestionInput } from '../../../shared/types';
import {
  SAMPLE_CLOSED_WINDOW_CLOSES_DAYS_BEFORE_END,
  SAMPLE_CLOSED_WINDOW_OPENS_DAYS_BEFORE_END,
  SAMPLE_OPEN_WINDOW_DAYS,
  SAMPLE_PERIOD_DAYS,
} from '../sampleConstants';
import { formatClosedSampleNames, OPEN_SAMPLE_NAME } from './formatSampleReviewName';
import { dayOffset, type SampleSlot } from './planSampleCalendar';

export interface SampleReviews {
  /** The Closed reviews, in the order of the slots given: 0 is the most recent. */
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

/**
 * The reviews of one set: one Closed review per slot given (`planSampleCalendar`, each with the
 * teams of its slot) and the Open one of today with every team. Manager and answers are not part
 * of them.
 *
 * A Closed review is told apart from the Open one by its window, which opens before the period
 * ends; the Open one opens the day it ends. See `isBornClosedSample` in `insight`.
 */
export const buildSampleReviews = (
  input: {
    readonly actorAccountId: string;
    /** Every chosen team, in the order of choice. */
    readonly teamIds: readonly string[];
    readonly slots: readonly SampleSlot[];
    readonly now: IsoDateTime;
  },
  ids: IdProvider,
): SampleReviews => {
  const { actorAccountId, teamIds, slots, now } = input;
  const today = dayOffset(now, 0);
  const base = { createdBy: actorAccountId, isSample: true };

  const names = formatClosedSampleNames(slots);
  const closed = slots.map((slot, index): Review => {
    const { periodFrom, periodTo } = slot;
    const windowOpens = dayOffset(periodTo, -SAMPLE_CLOSED_WINDOW_OPENS_DAYS_BEFORE_END);
    return {
      ...base,
      teamIds: [...slot.teamIds],
      id: ids.newId(),
      name: names[index] as string,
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
    teamIds: [...teamIds],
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
