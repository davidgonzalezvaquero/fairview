import type { Assignment, AssignmentStatus, PeerLabel, Rating } from '../../../../shared/types';
import type {
  InsightAnswer,
  Participant,
  PersonSummary,
  ProjectMembership,
  Question,
  Review,
  ReviewInsightData,
} from '../../entities';
import type { StoredReviewThemes } from '../../ports';
import type { InsightReadDependencies } from '../loadInsightContext';

export const review: Review = {
  id: 'r1',
  name: 'H2 review',
  status: 'CLOSED',
  periodFrom: '2026-01-01',
  periodTo: '2026-06-30',
  windowOpens: '2026-07-01',
  windowCloses: '2026-07-15',
  teamIds: ['t1', 't2'],
  createdBy: 'hr',
  closedAt: '2026-07-16T00:00:00.000Z',
};

export const questions: readonly Question[] = [
  { order: 2, competency: 'Teamwork' },
  { order: 1, competency: 'Delivery' },
].map(({ order, competency }) => ({
  id: `q${order}`,
  reviewId: 'r1',
  order,
  title: `Question ${order}`,
  competency,
  scaleMin: 1,
  scaleMax: 5,
}));

export const idOf = (n: number): string => `acc-${n}`;
export const keyOf = (n: number): string => `key-${n}`;
const LABELS: readonly PeerLabel[] = ['A', 'B', 'C'];

export interface PersonSeed {
  readonly n: number;
  readonly teamId?: string;
  readonly manager?: string;
  /** Rating of every self answer. `null` = self-review not submitted. */
  readonly self?: Rating | null;
  /** Rating each peer gives to every question. */
  readonly peers?: readonly [Rating, Rating, Rating];
  readonly submittedPeers?: 0 | 1 | 2 | 3;
  readonly removedPeer?: boolean;
  readonly peerEvidence?: boolean;
  readonly comments?: boolean;
  /** Numbers of the 3 reviewers. */
  readonly reviewers?: readonly [number, number, number];
}

const seedPerson = (seed: PersonSeed): ReviewInsightData => {
  const { n, self = 4, peers = [4, 4, 4], submittedPeers = 3 } = seed;
  const reviewee = idOf(n);
  const reviewers = seed.reviewers ?? [n + 1, n + 2, n + 3];
  const assignments: Assignment[] = [
    {
      id: `asg-${n}-self`,
      reviewId: 'r1',
      revieweeId: reviewee,
      reviewerId: reviewee,
      type: 'SELF',
      status: self === null ? 'IN_PROGRESS' : 'SUBMITTED',
    },
    ...LABELS.map((label, index): Assignment => {
      const status: AssignmentStatus = index < submittedPeers ? 'SUBMITTED' : 'IN_PROGRESS';
      return {
        id: `asg-${n}-${label}`,
        reviewId: 'r1',
        revieweeId: reviewee,
        reviewerId: idOf(reviewers[index] ?? 0),
        type: 'PEER',
        peerLabel: label,
        status,
        removedAt: seed.removedPeer && index === 2 ? '2026-07-02' : undefined,
      };
    }),
  ];
  const answers = assignments.flatMap((assignment, index) => {
    if (assignment.status !== 'SUBMITTED') return [];
    const isSelf = assignment.type === 'SELF';
    const rating = (isSelf ? self : peers[index - 1]) ?? 3;
    return questions.map((question): InsightAnswer => ({
      id: `ans-${assignment.id}-${question.id}`,
      assignmentId: assignment.id,
      questionId: question.id,
      rating,
      comment:
        seed.comments === false
          ? undefined
          : `${isSelf ? 'Self' : 'Peer'} comment ${n} ${question.id}`,
      updatedAt: '2026-07-10T00:00:00.000Z',
      hasEvidence: seed.peerEvidence ?? true,
    }));
  });
  return {
    participants: [
      {
        reviewId: 'r1',
        accountId: reviewee,
        teamId: seed.teamId ?? 't1',
        managerAccountId: seed.manager,
      },
    ],
    assignments,
    answers,
  };
};

export const dataset = (...seeds: readonly PersonSeed[]): ReviewInsightData => {
  const people = seeds.map(seedPerson);
  return {
    participants: people.flatMap((p): readonly Participant[] => p.participants),
    assignments: people.flatMap((p) => p.assignments),
    answers: people.flatMap((p) => p.answers),
  };
};

export const project = (
  projectKey: string,
  members: readonly number[],
  projectName = projectKey,
): ProjectMembership => ({ projectKey, projectName, memberAccountIds: members.map(idOf) });

export const namesFor = (count: number): ReadonlyMap<string, string> =>
  new Map(Array.from({ length: count }, (_, i) => [idOf(i + 1), `Person ${i + 1}`]));

export const teamNames: ReadonlyMap<string, string> = new Map([
  ['t1', 'Atlas'],
  ['t2', 'Boreal'],
]);

export const summary = (n: number): PersonSummary => ({
  reviewId: 'r1',
  accountId: idOf(n),
  strengths: 'Clear',
  whereToGrow: 'Estimates',
  context: '',
  generatedAt: '2026-07-16T00:00:00.000Z',
});

export const makeDependencies = (
  data: ReviewInsightData,
  overrides: {
    readonly review?: Review | null;
    readonly projects?: readonly ProjectMembership[];
    readonly names?: ReadonlyMap<string, string>;
    readonly summary?: PersonSummary | null;
    readonly storedThemes?: StoredReviewThemes;
  } = {},
) => {
  let storedThemes = overrides.storedThemes ?? null;
  const stored = overrides.review === undefined ? review : overrides.review;
  const projects = overrides.projects;
  return {
    reviews: {
      getReview: jest.fn(async () => stored),
      listQuestions: jest.fn(async () => questions),
      listQuestionsByReviews: jest.fn(
        async (ids: readonly string[]) => new Map(ids.map((id) => [id, questions])),
      ),
      listReviewsByStatus: jest.fn(async () => (stored ? [stored] : [])),
      markClosed: jest.fn(async () => true),
      listReviewsManagedBy: jest.fn(async () => []),
    },
    data: {
      loadReviewData: jest.fn(async () => data),
      loadReviewsData: jest.fn(
        async (ids: readonly string[]) => new Map(ids.map((id) => [id, data])),
      ),
      listSelfEvidence: jest.fn<
        ReturnType<InsightReadDependencies['data']['listSelfEvidence']>,
        [string, string]
      >(async () => []),
      countPeerEvidenceItems: jest.fn(async () => 0),
    },
    names: { listDisplayNames: jest.fn(async () => overrides.names ?? namesFor(12)) },
    teams: { listTeamNames: jest.fn(async () => teamNames) },
    keys: { keyFor: (_reviewId: string, accountId: string) => accountId.replace('acc', 'key') },
    summaries: {
      findSummary: jest.fn(async () => overrides.summary ?? null),
      listSummarizedAccountIds: jest.fn(async (): Promise<readonly string[]> => []),
      saveSummary: jest.fn(async () => undefined),
    },
    projects: projects ? { listProjects: jest.fn(async () => projects) } : undefined,
    // Keeps the first themes saved, as the SQL adapter does.
    themes: {
      findThemes: jest.fn(async () => storedThemes),
      saveThemes: jest.fn(async (_reviewId: string, themes: StoredReviewThemes) => {
        storedThemes ??= themes;
      }),
    },
    clock: { now: () => '2026-07-20T00:00:00.000Z' },
  };
};

export const hr = { actorAccountId: 'acc-hr', isHrAdmin: true } as const;
export const manager = { actorAccountId: 'acc-boss', isHrAdmin: false } as const;
