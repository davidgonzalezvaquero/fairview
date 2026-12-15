import type {
  Answer,
  Assignment,
  AssignmentStatus,
  Question,
  Review,
} from '../../../../shared/types';
import type { Evidence } from '../../../../evidence/domain/entities';
import type {
  EvidenceRepository,
  EvidenceSource,
  FilterEvidenceByPeriod,
} from '../../../../evidence/domain/ports';
import { filterEvidenceByPeriod } from '../../../../evidence/domain/services/filterEvidenceByPeriod';
import type {
  AnswerRepository,
  AssessmentReviewReader,
  Clock,
  IdProvider,
  ParticipantNameReader,
  ReviewerAssignmentRepository,
} from '../../ports';

interface FakeDependencies {
  readonly assignments: jest.Mocked<ReviewerAssignmentRepository>;
  readonly reviews: jest.Mocked<AssessmentReviewReader>;
  readonly answers: jest.Mocked<AnswerRepository>;
  readonly names: jest.Mocked<ParticipantNameReader>;
  readonly ids: IdProvider;
  readonly clock: Clock;
  readonly evidence: jest.Mocked<EvidenceRepository>;
  readonly sources: readonly EvidenceSource[];
  readonly filterByPeriod: FilterEvidenceByPeriod;
}

export const review: Review = {
  id: 'r1',
  name: 'H2 review',
  status: 'OPEN',
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
  windowOpens: '2026-11-01',
  windowCloses: '2026-12-15',
  teamIds: ['t1'],
  createdBy: 'hr',
};

export const question = (order: number, reviewId = 'r1'): Question => ({
  id: `${reviewId}-q${order}`,
  reviewId,
  order,
  title: `Question ${order}`,
  competency: 'Delivery',
  scaleMin: 1,
  scaleMax: 5,
});

export const assignment = (overrides: Partial<Assignment> = {}): Assignment => ({
  id: 'a1',
  reviewId: 'r1',
  revieweeId: 'acc-lucia',
  reviewerId: 'acc-me',
  type: 'PEER',
  peerLabel: 'A',
  status: 'NOT_STARTED',
  ...overrides,
});

export const answer = (questionId: string, overrides: Partial<Answer> = {}): Answer => ({
  id: `ans-${questionId}`,
  assignmentId: 'a1',
  questionId,
  rating: 3,
  updatedAt: '2026-11-20T00:00:00.000Z',
  ...overrides,
});

export const storedEvidence = (answerId: string, overrides: Partial<Evidence> = {}): Evidence => ({
  id: `ev-${answerId}`,
  answerId,
  type: 'JIRA',
  externalId: 'FV-1',
  title: 'Ship the release',
  url: 'https://site.atlassian.net/browse/FV-1',
  suggestedByRovo: true,
  ...overrides,
});

export const makeDependencies = (
  seed: {
    assignments?: readonly Assignment[];
    reviews?: readonly Review[];
    questions?: readonly Question[];
    answers?: readonly Answer[];
    names?: ReadonlyMap<string, string>;
    evidence?: readonly Evidence[];
    sources?: readonly EvidenceSource[];
  } = {},
): FakeDependencies => {
  const assignments = seed.assignments ?? [assignment()];
  const reviews = seed.reviews ?? [review];
  const questions = seed.questions ?? [question(2), question(1)];
  const answers = seed.answers ?? [];
  const names =
    seed.names ??
    new Map([
      ['acc-lucia', 'Lucía Gómez'],
      ['acc-me', 'Marta Ruiz'],
    ]);

  return {
    assignments: {
      findAssignment: jest.fn(async (id: string) => assignments.find((a) => a.id === id) ?? null),
      listByReviewer: jest.fn(async (reviewerId: string) =>
        assignments.filter((a) => a.reviewerId === reviewerId),
      ),
      updateStatus: jest.fn<Promise<void>, [string, AssignmentStatus]>(async () => undefined),
    },
    reviews: {
      getReview: jest.fn(async (id: string) => reviews.find((r) => r.id === id) ?? null),
      listQuestions: jest.fn(async (id: string) => questions.filter((q) => q.reviewId === id)),
    },
    answers: {
      listAnswers: jest.fn(async (id: string) => answers.filter((a) => a.assignmentId === id)),
      countAnswersByAssignmentIds: jest.fn(
        async (assignmentIds: readonly string[], questionIds: readonly string[]) =>
          new Map(
            assignmentIds.map((id) => [
              id,
              answers.filter((a) => a.assignmentId === id && questionIds.includes(a.questionId))
                .length,
            ]),
          ),
      ),
      saveAnswer: jest.fn(async (saved: Answer) => saved),
    },
    names: {
      listDisplayNames: jest.fn<Promise<ReadonlyMap<string, string>>, [string]>(async () => names),
    },
    ids: { newId: () => 'new-id' },
    clock: { now: () => '2026-11-28T10:00:00.000Z' },
    evidence: {
      listByAnswerIds: jest.fn(async (ids: readonly string[]) =>
        (seed.evidence ?? []).filter((item) => ids.includes(item.answerId)),
      ),
      replaceForAnswer: jest.fn<Promise<void>, [string, readonly Evidence[]]>(
        async () => undefined,
      ),
    },
    sources: seed.sources ?? [],
    filterByPeriod: filterEvidenceByPeriod,
  };
};
