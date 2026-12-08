import type { IdProvider, RandomSource } from '../../../assignment/domain/ports';
import { shuffleItems } from '../../../assignment/domain/services/shuffleItems';
import type { EvidenceCandidate } from '../../../evidence/domain/entities';
import type { Answer, Assignment, Evidence, IsoDateTime, Question, Rating } from '../../../shared/types';
import { SAMPLE_MAX_EVIDENCE_PER_ANSWER } from '../sampleConstants';
import { composeSampleComment } from './composeSampleComment';
import { pickSampleRating } from './pickSampleRating';

export interface SampleAnswers {
  readonly answers: readonly Answer[];
  readonly evidence: readonly Evidence[];
}

const isExtreme = (rating: Rating): boolean => rating === 1 || rating === 5;

/**
 * Answers and evidence of the Closed review: one answer per submitted assignment and
 * question. A 1 or a 5 always carries evidence; the others carry 0 to 2. The evidence is
 * the reviewee's own, the same for every possible reviewer (D-03).
 */
export const buildSampleAnswers = (
  assignments: readonly Assignment[],
  questions: readonly Question[],
  evidenceByReviewee: ReadonlyMap<string, readonly EvidenceCandidate[]>,
  dependencies: { readonly ids: IdProvider; readonly random: RandomSource; readonly now: IsoDateTime },
): SampleAnswers => {
  const { ids, random, now } = dependencies;
  const answers: Answer[] = [];
  const evidence: Evidence[] = [];
  for (const assignment of assignments) {
    if (assignment.status !== 'SUBMITTED') continue;
    const available = evidenceByReviewee.get(assignment.revieweeId) ?? [];
    for (const question of questions) {
      const rating = pickSampleRating(available.length > 0, random);
      const room = Math.min(SAMPLE_MAX_EVIDENCE_PER_ANSWER, available.length);
      const count = isExtreme(rating) ? 1 + random.nextInt(room) : room === 0 ? 0 : random.nextInt(room + 1);
      const attached = shuffleItems(available, random).slice(0, count);
      const answerId = ids.newId();
      answers.push({
        id: answerId,
        assignmentId: assignment.id,
        questionId: question.id,
        rating,
        comment: composeSampleComment(rating, question.competency, attached[0], random),
        updatedAt: now,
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
