import type { Clock } from '../../../answer/domain/ports';
import { err, ok } from '../../../shared/result';
import type { CrossPeriodFilter, FilterOptionView, Result } from '../../../shared/types';
import type {
  InsightViewer,
  Participant,
  PeriodSlice,
  Question,
  Review,
  ReviewInsightData,
} from '../entities';
import type {
  InsightDataReader,
  InsightReviewRepository,
  ParticipantListReader,
  SubmissionPresenceReader,
  TeamNameReader,
} from '../ports';
import { countsInGeneralInsights } from './countsInGeneralInsights';
import { resolveInsightScope } from './resolveInsightScope';
import { selectCrossPeriodReviews } from './selectCrossPeriodReviews';

const MIN_REVIEWS = 2;

export interface CrossPeriodDependencies {
  readonly reviews: InsightReviewRepository;
  readonly participants: ParticipantListReader;
  readonly data: InsightDataReader;
  readonly presence: SubmissionPresenceReader;
  readonly teams: TeamNameReader;
  readonly clock: Clock;
}

export type CrossPeriodInput = CrossPeriodFilter & { readonly viewer: InsightViewer };

export interface CrossPeriodContext {
  /** Oldest first. */
  readonly slices: readonly PeriodSlice[];
  readonly teams: readonly FilterOptionView[];
  readonly teamNames: ReadonlyMap<string, string>;
  /** Fewer than 2 closed reviews with answers in the viewer's scope, counted before the range. */
  readonly notEnoughReviews: boolean;
}

interface ScopedReview {
  readonly review: Review;
  /** Participants of the review the viewer may see. */
  readonly participants: readonly Participant[];
}

/**
 * A review where the viewer has nobody is dropped, not an error (D-18). One query for the
 * participants of every review, never one per review.
 */
const scopeReviews = async (
  viewer: InsightViewer,
  reviews: readonly Review[],
  reader: ParticipantListReader,
): Promise<readonly ScopedReview[]> => {
  const participantsOf = await reader.listParticipantsByReviews(reviews.map((review) => review.id));
  return reviews.flatMap((review): readonly ScopedReview[] => {
    const participants = participantsOf.get(review.id) ?? [];
    const scope = resolveInsightScope(viewer, participants);
    if (!scope.ok) return [];
    const visible = scope.value;
    return [
      {
        review,
        participants:
          visible.kind === 'ALL'
            ? participants
            : participants.filter((p) => visible.accountIds.has(p.accountId)),
      },
    ];
  });
};

/** Teams with a readable name among the people in scope, by name. */
const teamOptions = (
  scoped: readonly ScopedReview[],
  teamNames: ReadonlyMap<string, string>,
): readonly FilterOptionView[] =>
  [...new Set(scoped.flatMap(({ participants }) => participants.map((p) => p.teamId)))]
    .flatMap((id) => {
      const name = teamNames.get(id)?.trim();
      return name ? [{ id, name }] : [];
    })
    .sort((left, right) => left.name.localeCompare(right.name) || left.id.localeCompare(right.id));

/**
 * Permission, scope, team and range, in that order; answers and questions are loaded only
 * for the reviews shown. `latest` keeps only the most recent of them.
 */
export const loadCrossPeriodContext = async (
  input: CrossPeriodInput,
  deps: CrossPeriodDependencies,
  options?: { readonly latest: number },
): Promise<Result<CrossPeriodContext>> => {
  // Sample reviews count here (D-07 point 14), but only for HR admins and only the ones that
  // were created Closed: the Open sample never does, not even after it closes by itself.
  // A viewer who is not HR admin never asks SQL for samples; the filter below is the second line.
  const samples = input.viewer.isHrAdmin ? ({ kind: 'ALL' } as const) : ({ kind: 'NONE' } as const);
  const closed = (await deps.reviews.listReviewsByStatus('CLOSED', samples)).filter((review) =>
    countsInGeneralInsights(review, input.viewer),
  );
  const scoped = await scopeReviews(input.viewer, closed, deps.participants);
  if (!input.viewer.isHrAdmin && scoped.length === 0) {
    return err('FORBIDDEN', 'You do not have access to these insights');
  }

  const teamNames = await deps.teams.listTeamNames(input.viewer.actorAccountId);
  const teams = teamOptions(scoped, teamNames);
  const { teamId, range } = input;
  if (teamId !== undefined && !teams.some((team) => team.id === teamId)) {
    return err('VALIDATION_ERROR', 'Unknown team');
  }

  const peopleOf = new Map<string, readonly string[]>(
    scoped.map(({ review, participants }) => {
      const inTeam = participants.filter((p) => teamId === undefined || p.teamId === teamId);
      return [review.id, [...new Set(inTeam.map((p) => p.accountId))]];
    }),
  );
  const scopeOf = new Map<string, readonly string[]>(
    scoped.map(({ review, participants }) => [
      review.id,
      [...new Set(participants.map((p) => p.accountId))],
    ]),
  );
  const withPeople = scoped
    .map(({ review }) => review)
    .filter((review) => (peopleOf.get(review.id)?.length ?? 0) > 0);
  // Closed reviews without any submitted assignment are left out before the range (R11).
  const withSubmissions = await deps.presence.listReviewIdsWithSubmissions(
    withPeople.map((review) => review.id),
  );
  const eligible = withPeople.filter((review) => withSubmissions.has(review.id));
  const notEnoughReviews = eligible.length < MIN_REVIEWS;
  const inRange = notEnoughReviews
    ? []
    : selectCrossPeriodReviews(eligible, range, deps.clock.now());
  const shown = options ? inRange.slice(Math.max(0, inRange.length - options.latest)) : inRange;

  // Two queries per table for every review shown (IN), never one per review.
  const shownIds = shown.map((review) => review.id);
  const [questionsOf, dataOf] =
    shownIds.length === 0
      ? [new Map<string, readonly Question[]>(), new Map<string, ReviewInsightData>()]
      : await Promise.all([
          deps.reviews.listQuestionsByReviews(shownIds),
          deps.data.loadReviewsData(shownIds),
        ]);
  const slices = shown.map((review): PeriodSlice => ({
    review,
    questions: questionsOf.get(review.id) ?? [],
    data: dataOf.get(review.id) ?? { participants: [], assignments: [], answers: [] },
    personIds: peopleOf.get(review.id) ?? [],
    scopePersonIds: scopeOf.get(review.id) ?? [],
  }));
  return ok({ slices, teams, teamNames, notEnoughReviews });
};
