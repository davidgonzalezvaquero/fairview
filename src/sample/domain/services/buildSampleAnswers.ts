import type { IdProvider, RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type {
  Answer,
  Assignment,
  Evidence,
  IsoDateTime,
  Question,
  Rating,
} from '../../../shared/types';
import {
  SAMPLE_MAX_EVIDENCE_PER_ANSWER,
  SAMPLE_SHIFT_MAX,
  SAMPLE_SHIFT_MIN,
} from '../sampleConstants';
import type { SamplePersonPlan } from '../sampleStories';
import { composeSampleComment } from './composeSampleComment';
import { pickDisagreeingRatings } from './pickDisagreeingRatings';
import { pickSampleRating, profileFor } from './pickSampleRating';
import { projectKeyOf } from './projectKeyOf';

export interface SampleAnswers {
  readonly answers: readonly Answer[];
  readonly evidence: readonly Evidence[];
}

const isExtreme = (rating: Rating): boolean => rating === 1 || rating === 5;

const clampShift = (shift: number): number =>
  Math.min(SAMPLE_SHIFT_MAX, Math.max(SAMPLE_SHIFT_MIN, shift));

/**
 * Answers and evidence of one Closed review: one answer per submitted assignment and question.
 * A 1 or a 5 always carries evidence; the others carry 0 to 2, more often in the recent periods.
 * The evidence is the reviewee's own in that period, the same for every possible reviewer (D-03).
 * A person without evidence in the period gets 2 to 4 and none.
 *
 * `plans` (by reviewee) move the ratings and choose the comment themes of each reviewed person
 * (D-07 point 15). They only look at the REVIEWED person, never at the reviewer (D-03): with
 * PEERS_DISAGREE the three ratings of a question are drawn together and dealt out in random order.
 */
export const buildSampleAnswers = (
  assignments: readonly Assignment[],
  questions: readonly Question[],
  evidenceByReviewee: ReadonlyMap<string, readonly EvidenceCandidate[]>,
  dependencies: {
    readonly ids: IdProvider;
    readonly random: RandomSource;
    readonly updatedAt: IsoDateTime;
    /** `k` of the review: 0 is the most recent period. */
    readonly periodIndex: number;
    /** Stories by reviewee `accountId`. Absent or missing: no story. */
    readonly plans?: ReadonlyMap<string, SamplePersonPlan>;
  },
): SampleAnswers => {
  const { ids, random, updatedAt, periodIndex, plans } = dependencies;
  const attachPercent = profileFor(periodIndex).evidenceAttachPercent;
  const answers: Answer[] = [];
  const evidence: Evidence[] = [];
  // Triples of the PEERS_DISAGREE people: one per reviewee and question, dealt out in order.
  const disagreeing = new Map<string, { ratings: readonly Rating[]; used: number }>();
  for (const assignment of assignments) {
    if (assignment.status !== 'SUBMITTED') continue;
    const isSelf = assignment.type === 'SELF';
    const plan = plans?.get(assignment.revieweeId);
    const period = plan?.periods[periodIndex];
    const projectKey = isSelf ? undefined : plan?.projectKeyByPeriod?.[periodIndex];
    const available = evidenceByReviewee.get(assignment.revieweeId) ?? [];
    const room = Math.min(SAMPLE_MAX_EVIDENCE_PER_ANSWER, available.length);
    for (const question of questions) {
      const hasEvidence = available.length > 0;
      let rating: Rating;
      if (!isSelf && period?.wide) {
        const key = `${assignment.revieweeId}|${question.id}`;
        const dealt = disagreeing.get(key) ?? {
          ratings: pickDisagreeingRatings(hasEvidence, random),
          used: 0,
        };
        rating = dealt.ratings[dealt.used % dealt.ratings.length] as Rating;
        disagreeing.set(key, { ratings: dealt.ratings, used: dealt.used + 1 });
      } else {
        const shift = isSelf
          ? period?.selfShift
          : period
            ? clampShift(period.peerShift)
            : undefined;
        rating = pickSampleRating(hasEvidence, random, {
          periodIndex,
          competencyOrder: question.order,
          isSelf,
          ...(shift !== undefined ? { shift } : {}),
        });
      }
      const ofProject = projectKey
        ? available.filter((item) => projectKeyOf(item.externalId) === projectKey)
        : [];
      const count = isExtreme(rating)
        ? 1 + random.nextInt(room)
        : room > 0 && random.nextInt(100) < attachPercent
          ? 1 + random.nextInt(room)
          : ofProject.length > 0
            ? 1
            : 0;
      const shuffled = shuffleItems(available, random);
      // The first item is the one the comment cites: one of the project when there is a decline.
      const first = shuffleItems(ofProject, random)[0];
      const attached = (
        first ? [first, ...shuffled.filter((item) => item !== first)] : shuffled
      ).slice(0, count);
      const answerId = ids.newId();
      answers.push({
        id: answerId,
        assignmentId: assignment.id,
        questionId: question.id,
        rating,
        comment: composeSampleComment(
          rating,
          question.competency,
          attached[0],
          random,
          isSelf ? undefined : period?.theme,
        ),
        updatedAt,
      });
      for (const item of attached) {
        evidence.push({
          id: ids.newId(),
          answerId,
          type: item.type,
          externalId: item.externalId,
          title: item.title,
          url: item.url,
          suggestedByRovo: false,
        });
      }
    }
  }
  return { answers, evidence };
};
