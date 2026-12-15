import type { ThemeDraft } from '../../../../rovo/domain/entities';
import { ok } from '../../../../shared/result';
import type { CrossPeriodThemeView, Result } from '../../../../shared/types';
import type { PeriodSlice, Question, Review, ReviewInsightData } from '../../entities';
import type { CrossPeriodThemeKey, ThemeMaterial } from '../../ports';
import type { CrossPeriodDependencies } from '../loadCrossPeriodContext';
import { dataset, namesFor, questions, review, teamNames, type PersonSeed } from './insightFakes';

export const NOW = '2026-11-30T12:00:00.000Z';

export interface PeriodSeed {
  readonly id: string;
  readonly periodTo: string;
  readonly people: readonly PersonSeed[];
  readonly status?: Review['status'];
  /** Competency of `q1` and `q2`. */
  readonly competencies?: readonly [string, string];
  /** Other fields of the review, such as `isSample` and its window. */
  readonly review?: Partial<Review>;
}

export const reviewOf = (id: string, periodTo: string, extra: Partial<Review> = {}): Review => ({
  ...review,
  id,
  name: `Review ${id}`,
  periodFrom: periodTo,
  periodTo,
  closedAt: periodTo,
  ...extra,
});

const questionsOf = (seed: PeriodSeed): readonly Question[] =>
  questions.map((question) => ({
    ...question,
    reviewId: seed.id,
    competency: seed.competencies?.[question.order - 1] ?? question.competency,
  }));

export const sliceOf = (seed: PeriodSeed): PeriodSlice => {
  const data = dataset(...seed.people);
  return {
    review: reviewOf(seed.id, seed.periodTo, { status: seed.status ?? 'CLOSED', ...seed.review }),
    questions: questionsOf(seed),
    data,
    personIds: data.participants.map((p) => p.accountId),
    scopePersonIds: data.participants.map((p) => p.accountId),
  };
};

export const peopleOf = (
  numbers: readonly number[],
  extra: Omit<PersonSeed, 'n'> = {},
): readonly PersonSeed[] => numbers.map((n) => ({ n, ...extra }));

/** In-memory store that keeps the first themes saved for a key, as the SQL adapter does. */
export const crossPeriodThemeStore = () => {
  const stored = new Map<string, readonly CrossPeriodThemeView[]>();
  const keyOf = ({ reviews }: CrossPeriodThemeKey): string =>
    JSON.stringify(reviews.map(({ reviewId, personIds }) => [reviewId, [...personIds].sort()]));
  return {
    findThemes: jest.fn(async (key: CrossPeriodThemeKey) => stored.get(keyOf(key)) ?? null),
    saveThemes: jest.fn(
      async (key: CrossPeriodThemeKey, themes: readonly CrossPeriodThemeView[]) => {
        if (!stored.has(keyOf(key))) stored.set(keyOf(key), themes);
      },
    ),
  };
};

export const makeCrossDependencies = (
  seeds: readonly PeriodSeed[],
  overrides: {
    readonly names?: ReadonlyMap<string, string>;
    readonly teamNames?: ReadonlyMap<string, string>;
    readonly drafts?: readonly ThemeDraft[];
    /** Review ids with submissions. By default, those whose data has a SUBMITTED assignment. */
    readonly withSubmissions?: readonly string[];
  } = {},
) => {
  const slices = new Map(seeds.map((seed) => [seed.id, sliceOf(seed)]));
  const dataOf = (id: string): ReviewInsightData => slices.get(id)?.data ?? dataset();
  const all = [...slices.values()].map((slice) => slice.review);
  return {
    reviews: {
      getReview: jest.fn(async (id: string) => slices.get(id)?.review ?? null),
      listQuestions: jest.fn(async (id: string) => slices.get(id)?.questions ?? []),
      listQuestionsByReviews: jest.fn(
        async (ids: readonly string[]) =>
          new Map(ids.map((id) => [id, slices.get(id)?.questions ?? []])),
      ),
      // Returns every status, to prove the domain keeps CLOSED only.
      listReviewsByStatus: jest.fn(async () => all),
      markClosed: jest.fn(async () => true),
      listReviewsManagedBy: jest.fn(async () => []),
    },
    presence: {
      listReviewIdsWithSubmissions: jest.fn(
        async (ids: readonly string[]): Promise<ReadonlySet<string>> =>
          new Set(
            ids.filter((id) =>
              overrides.withSubmissions
                ? overrides.withSubmissions.includes(id)
                : dataOf(id).assignments.some((a) => a.status === 'SUBMITTED' && !a.removedAt),
            ),
          ),
      ),
    },
    participants: {
      listParticipants: jest.fn(async (id: string) => dataOf(id).participants),
      listParticipantsByReviews: jest.fn(
        async (ids: readonly string[]) => new Map(ids.map((id) => [id, dataOf(id).participants])),
      ),
    },
    data: {
      loadReviewData: jest.fn(async (id: string) => dataOf(id)),
      loadReviewsData: jest.fn(
        async (ids: readonly string[]) => new Map(ids.map((id) => [id, dataOf(id)])),
      ),
      listSelfEvidence: jest.fn<
        ReturnType<CrossPeriodDependencies['data']['listSelfEvidence']>,
        [string, string]
      >(async () => []),
      countPeerEvidenceItems: jest.fn(async () => 0),
    },
    teams: { listTeamNames: jest.fn(async () => overrides.teamNames ?? teamNames) },
    clock: { now: () => NOW },
    names: { listDisplayNames: jest.fn(async () => overrides.names ?? namesFor(200)) },
    detect: jest.fn<Promise<Result<readonly ThemeDraft[]>>, [ThemeMaterial]>(async () =>
      ok(overrides.drafts ?? []),
    ),
    themes: crossPeriodThemeStore(),
  };
};
