import type { ParticipantNameReader } from '../../../answer/domain/ports';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { Question, Review, ReviewInsightData } from '../entities';
import type {
  Clock,
  DetectThemes,
  PeerComment,
  ReviewThemeRepository,
  StoredReviewThemes,
  ThemeComment,
} from '../ports';
import { listPeerComments } from './listPeerComments';

export interface ReviewThemeGenerationDependencies {
  readonly names: ParticipantNameReader;
  readonly detect: DetectThemes;
  readonly themes: ReviewThemeRepository;
  readonly clock: Clock;
}

/** One comment per person and turn, so the LLM's comment limit cuts everyone alike. */
const interleave = (
  people: readonly { readonly revieweeId: string; readonly comments: readonly PeerComment[] }[],
): { revieweeByRef: Map<string, string>; comments: ThemeComment[] } => {
  const revieweeByRef = new Map<string, string>();
  const comments: ThemeComment[] = [];
  const turns = Math.max(0, ...people.map((person) => person.comments.length));
  for (let turn = 0; turn < turns; turn += 1) {
    for (const { revieweeId, comments: own } of people) {
      const comment = own[turn];
      if (!comment) continue;
      const ref = `c${comments.length + 1}`;
      revieweeByRef.set(ref, revieweeId);
      comments.push({ ref, competency: comment.competency, text: comment.text });
    }
  }
  return { revieweeByRef, comments };
};

/**
 * Themes of a closed review over all its people, stored on first use and never generated
 * again: every visit and filter reads the same result (D-16, revised 2026-12-02).
 */
export const findOrGenerateReviewThemes = async (
  input: {
    readonly review: Review;
    readonly data: ReviewInsightData;
    readonly questions: readonly Question[];
  },
  dependencies: ReviewThemeGenerationDependencies,
): Promise<Result<StoredReviewThemes>> => {
  const { review, data, questions } = input;
  const found = await dependencies.themes.findThemes(review.id);
  if (found) return ok(found);

  const people = [...new Set(data.participants.map((p) => p.accountId))]
    .sort()
    .map((revieweeId) => ({ revieweeId, comments: listPeerComments(data, questions, revieweeId) }))
    .filter((person) => person.comments.length > 0);
  const { revieweeByRef, comments } = interleave(people);

  // Without every name the comments cannot be redacted, so the LLM is not called (D-03).
  const names = await dependencies.names.listDisplayNames(review.id);
  if (!data.participants.every((p) => names.get(p.accountId)?.trim())) {
    return err('INTERNAL_ERROR', 'Participant names unavailable');
  }
  const detected = await dependencies.detect({ comments, redactedNames: [...names.values()] });
  if (!detected.ok) return detected;

  const referenced = new Set(detected.value.flatMap((draft) => draft.refs));
  const themes: StoredReviewThemes = {
    drafts: detected.value,
    revieweeByRef: new Map([...revieweeByRef].filter(([ref]) => referenced.has(ref))),
  };
  await dependencies.themes.saveThemes(review.id, themes, dependencies.clock.now());
  // A concurrent first visit may have stored first: everyone reads that one.
  return ok((await dependencies.themes.findThemes(review.id)) ?? themes);
};
