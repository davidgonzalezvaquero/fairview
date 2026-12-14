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

interface Draft {
  readonly assignment: Assignment;
  readonly question: Question;
  readonly rating: Rating;
  readonly isSelf: boolean;
  /** Evidence of the reviewed person. */
  readonly available: readonly EvidenceCandidate[];
  /** The part of it in the project of their decline, if any: cited whatever the share. */
  readonly ofProject: readonly EvidenceCandidate[];
}

/**
 * Which answers carry 1 to 2 items: every 1 or 5, then at least one per question, then peer
 * answers at random up to the share of the profile. Only answers of a person with evidence.
 */
const pickCarriers = (
  drafts: readonly Draft[],
  sharePercent: number,
  random: RandomSource,
): ReadonlySet<Draft> => {
  const eligible = drafts.filter((draft) => draft.available.length > 0);
  const carriers = new Set(
    eligible.filter(
      (draft) => isExtreme(draft.rating) || (draft.isSelf && random.nextInt(100) < sharePercent),
    ),
  );
  const cited = new Set(eligible.filter((draft) => draft.ofProject.length > 0));
  const shuffled = shuffleItems(
    eligible.filter((draft) => !carriers.has(draft) && !cited.has(draft)),
    random,
  );
  // Peers first, so a Self answer is only used for a question no peer answer can cover.
  const candidates = [
    ...shuffled.filter((draft) => !draft.isSelf),
    ...shuffled.filter((draft) => draft.isSelf),
  ];
  const covered = new Set([...carriers, ...cited].map((draft) => draft.question.id));
  for (const draft of candidates) {
    if (covered.has(draft.question.id)) continue;
    covered.add(draft.question.id);
    carriers.add(draft);
  }
  const peerCount = drafts.filter((draft) => !draft.isSelf).length;
  const target = Math.round((sharePercent * peerCount) / 100);
  let peers = [...new Set([...carriers, ...cited])].filter((draft) => !draft.isSelf).length;
  for (const draft of candidates) {
    if (peers >= target) break;
    if (draft.isSelf || carriers.has(draft)) continue;
    carriers.add(draft);
    peers += 1;
  }
  return carriers;
};

/**
 * Answers and evidence of one Closed review: one answer per submitted assignment and question.
 * A 1 or a 5 always carries evidence; every question has at least one answer with it and the
 * share of peer answers with it follows the profile of the review (`pickCarriers`).
 * The evidence is the reviewee's own, the same for every possible reviewer (D-03).
 * A person without evidence gets 2 to 4 and none.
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
    /** Slot of the review in the stories: 0 is the most recent period. */
    readonly periodIndex: number;
    /** Rating and evidence profile, 0 the newest. Absent: `periodIndex`. */
    readonly profileIndex?: number;
    /** Stories by reviewee `accountId`. Absent or missing: no story. */
    readonly plans?: ReadonlyMap<string, SamplePersonPlan>;
  },
): SampleAnswers => {
  const { ids, random, updatedAt, periodIndex, plans } = dependencies;
  const profileIndex = dependencies.profileIndex ?? periodIndex;
  // Triples of the PEERS_DISAGREE people: one per reviewee and question, dealt out in order.
  const disagreeing = new Map<string, { ratings: readonly Rating[]; used: number }>();
  const drafts: Draft[] = [];
  for (const assignment of assignments) {
    if (assignment.status !== 'SUBMITTED') continue;
    const isSelf = assignment.type === 'SELF';
    const plan = plans?.get(assignment.revieweeId);
    const period = plan?.periods[periodIndex];
    const projectKey = isSelf ? undefined : plan?.projectKeyByPeriod?.[periodIndex];
    const available = evidenceByReviewee.get(assignment.revieweeId) ?? [];
    const ofProject = projectKey
      ? available.filter((item) => projectKeyOf(item.externalId) === projectKey)
      : [];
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
          periodIndex: profileIndex,
          competencyOrder: question.order,
          isSelf,
          ...(shift !== undefined ? { shift } : {}),
        });
      }
      drafts.push({ assignment, question, rating, isSelf, available, ofProject });
    }
  }

  const carriers = pickCarriers(drafts, profileFor(profileIndex).evidenceSharePercent, random);
  const answers: Answer[] = [];
  const evidence: Evidence[] = [];
  for (const draft of drafts) {
    const { assignment, question, rating, available, ofProject } = draft;
    const room = Math.min(SAMPLE_MAX_EVIDENCE_PER_ANSWER, available.length);
    const count = carriers.has(draft) ? 1 + random.nextInt(room) : ofProject.length > 0 ? 1 : 0;
    const shuffled = shuffleItems(available, random);
    // The first item is the one the comment cites: one of the project when there is a decline.
    const first = shuffleItems(ofProject, random)[0];
    const attached = (
      first ? [first, ...shuffled.filter((item) => item !== first)] : shuffled
    ).slice(0, count);
    const theme = draft.isSelf
      ? undefined
      : plans?.get(assignment.revieweeId)?.periods[periodIndex]?.theme;
    const answerId = ids.newId();
    answers.push({
      id: answerId,
      assignmentId: assignment.id,
      questionId: question.id,
      rating,
      comment: composeSampleComment(rating, question.competency, attached[0], random, theme),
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
  return { answers, evidence };
};
