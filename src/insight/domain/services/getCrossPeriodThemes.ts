import type { ParticipantNameReader } from '../../../answer/domain/ports';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { CrossPeriodThemesView, PeriodSlice } from '../entities';
import type { CrossPeriodThemeRepository, DetectThemes, PeerComment, ThemeComment } from '../ports';
import { classifyThemeTrends } from './classifyThemeTrends';
import { listPeerComments } from './listPeerComments';
import {
  loadCrossPeriodContext,
  type CrossPeriodDependencies,
  type CrossPeriodInput,
} from './loadCrossPeriodContext';
import { MIN_PEOPLE } from '../thresholds';

const REVIEWS_COMPARED = 2;
/** `detectThemes` caps a request at 200 comments, so each review gets half. */
const COMMENTS_PER_REVIEW = 100;

interface PersonComments {
  readonly revieweeId: string;
  readonly comments: readonly PeerComment[];
}

interface SourcedComment {
  readonly revieweeId: string;
  readonly comment: PeerComment;
}

interface ThemeSource {
  readonly reviewId: string;
  readonly revieweeId: string;
}

interface ReviewComments {
  readonly reviewId: string;
  readonly comments: readonly SourcedComment[];
}

const hidden = (): Result<CrossPeriodThemesView> => ok({ hidden: true, themes: [] });

const unavailable = (): Result<CrossPeriodThemesView> =>
  err('INTERNAL_ERROR', 'Unable to load themes');

const byContent = (left: PeerComment, right: PeerComment): number =>
  left.label.localeCompare(right.label) ||
  left.competency.localeCompare(right.competency) ||
  left.text.localeCompare(right.text);

/** Comments of each selected person who has any, in a fixed order. */
const commentsByPerson = (slice: PeriodSlice): readonly PersonComments[] =>
  [...slice.personIds]
    .sort()
    .map((revieweeId) => ({
      revieweeId,
      comments: [...listPeerComments(slice.data, slice.questions, revieweeId)].sort(byContent),
    }))
    .filter((person) => person.comments.length > 0);

/** One comment per person and turn, until the quota of the review is full. */
const takeByTurns = (people: readonly PersonComments[]): readonly SourcedComment[] => {
  const turns = Math.max(0, ...people.map((person) => person.comments.length));
  return Array.from({ length: turns }, (_, turn) =>
    people.flatMap(({ revieweeId, comments }): SourcedComment[] => {
      const comment = comments[turn];
      return comment ? [{ revieweeId, comment }] : [];
    }),
  )
    .flat()
    .slice(0, COMMENTS_PER_REVIEW);
};

/** Opaque refs alternating both reviews, so their order does not tell the period. */
const buildRequest = (
  reviews: readonly ReviewComments[],
): { refs: ReadonlyMap<string, ThemeSource>; comments: readonly ThemeComment[] } => {
  const refs = new Map<string, ThemeSource>();
  const comments: ThemeComment[] = [];
  const turns = Math.max(0, ...reviews.map((review) => review.comments.length));
  for (let turn = 0; turn < turns; turn += 1) {
    for (const review of reviews) {
      const source = review.comments[turn];
      if (!source) continue;
      const ref = `c${comments.length + 1}`;
      refs.set(ref, { reviewId: review.reviewId, revieweeId: source.revieweeId });
      const { competency, text } = source.comment;
      comments.push({ ref, competency, text });
    }
  }
  return { refs, comments };
};

/** Every participant name of both reviews, or null when any is missing. */
const redactionNames = async (
  slices: readonly PeriodSlice[],
  reader: ParticipantNameReader,
): Promise<readonly string[] | null> => {
  const found = new Set<string>();
  for (const slice of slices) {
    const names = await reader.listDisplayNames(slice.review.id);
    if (!slice.data.participants.every((p) => names.get(p.accountId)?.trim())) return null;
    for (const name of names.values()) found.add(name);
  }
  return [...found];
};

/**
 * Themes of the two latest reviews shown, in one LLM call. Both are closed, so the result is
 * stored per reviews and people and the same comparison never calls the LLM again (D-16, D-18).
 */
export const getCrossPeriodThemes = async (
  input: CrossPeriodInput,
  deps: CrossPeriodDependencies & {
    readonly names: ParticipantNameReader;
    readonly detect: DetectThemes;
    readonly themes: CrossPeriodThemeRepository;
  },
): Promise<Result<CrossPeriodThemesView>> => {
  const loaded = await loadCrossPeriodContext(input, deps, { latest: REVIEWS_COMPARED });
  if (!loaded.ok) return loaded;
  const { slices } = loaded.value;
  const [previous, latest] = slices;
  if (!previous || !latest) return hidden();

  const candidates = slices.map((slice) => ({
    reviewId: slice.review.id,
    people: commentsByPerson(slice),
  }));
  if (candidates.some(({ people }) => people.length < MIN_PEOPLE)) return hidden();
  const key = {
    reviews: candidates.map(({ reviewId, people }) => ({
      reviewId,
      personIds: people.map((person) => person.revieweeId),
    })),
  };
  const stored = await deps.themes.findThemes(key);
  if (stored) return ok({ hidden: false, themes: stored });

  const reviews = candidates.map(({ reviewId, people }) => ({
    reviewId,
    comments: takeByTurns(people),
  }));
  const { refs, comments } = buildRequest(reviews);

  // Without every name the comments cannot be redacted, so the LLM is not called (D-03).
  const redactedNames = await redactionNames(slices, deps.names);
  if (!redactedNames) return unavailable();
  const detected = await deps.detect({ comments, redactedNames });
  if (!detected.ok) return unavailable();

  const themes = classifyThemeTrends({
    drafts: detected.value,
    refs,
    previousId: previous.review.id,
    latestId: latest.review.id,
    sent: new Map(reviews.map((review) => [review.reviewId, review.comments.length])),
  });
  await deps.themes.saveThemes(key, themes, deps.clock.now());
  // A concurrent first visit may have stored first: everyone reads that one.
  return ok({ hidden: false, themes: (await deps.themes.findThemes(key)) ?? themes });
};
