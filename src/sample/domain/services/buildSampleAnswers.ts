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
import { SAMPLE_MAX_EVIDENCE_PER_ANSWER } from '../sampleConstants';
import { composeSampleComment } from './composeSampleComment';
import { pickSampleRating, profileFor } from './pickSampleRating';

export interface SampleAnswers {
  readonly answers: readonly Answer[];
  readonly evidence: readonly Evidence[];
}

const isExtreme = (rating: Rating): boolean => rating === 1 || rating === 5;

/**
 * Answers and evidence of one Closed review: one answer per submitted assignment and question.
 * A 1 or a 5 always carries evidence; the others carry 0 to 2, more often in the recent periods.
 * The evidence is the reviewee's own in that period, the same for every possible reviewer (D-03).
 * A person without evidence in the period gets 2 to 4 and none.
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
  },
): SampleAnswers => {
  const { ids, random, updatedAt, periodIndex } = dependencies;
  const attachPercent = profileFor(periodIndex).evidenceAttachPercent;
  const answers: Answer[] = [];
  const evidence: Evidence[] = [];
  for (const assignment of assignments) {
    if (assignment.status !== 'SUBMITTED') continue;
    const available = evidenceByReviewee.get(assignment.revieweeId) ?? [];
    const room = Math.min(SAMPLE_MAX_EVIDENCE_PER_ANSWER, available.length);
    for (const question of questions) {
      const rating = pickSampleRating(available.length > 0, random, {
        periodIndex,
        competencyOrder: question.order,
        isSelf: assignment.type === 'SELF',
      });
      const count = isExtreme(rating)
        ? 1 + random.nextInt(room)
        : room > 0 && random.nextInt(100) < attachPercent
          ? 1 + random.nextInt(room)
          : 0;
      const attached = shuffleItems(available, random).slice(0, count);
      const answerId = ids.newId();
      answers.push({
        id: answerId,
        assignmentId: assignment.id,
        questionId: question.id,
        rating,
        comment: composeSampleComment(rating, question.competency, attached[0], random),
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
