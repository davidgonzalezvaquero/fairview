import type {
  Answer,
  AssessmentFormView,
  AssessmentQuestionView,
  MyAssignmentTaskView,
  Result,
} from '@shared/types';
import type { AssessmentApi } from '../../ports/AssessmentApi';

// Temporary in-memory adapter with sample data. U1 replaces it with the Forge bridge adapter.

const ok = <T>(value: T): Result<T> => ({ ok: true, value });

const fail = <T>(code: 'NOT_FOUND' | 'VALIDATION_ERROR', message: string): Result<T> => ({
  ok: false,
  error: { code, message },
});

const REVIEW = {
  reviewName: 'H2 2026 Performance Review',
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
};
const DEADLINE = '2027-01-15';

const QUESTIONS: readonly AssessmentQuestionView[] = [
  { competency: 'Execution', title: 'Delivers quality work on time' },
  { competency: 'Collaboration', title: 'Works well with others' },
].map((question, order) => ({
  ...question,
  id: `question-${order + 1}`,
  order,
  scaleMin: 1,
  scaleMax: 5,
}));

const PEOPLE = [
  { assignmentId: 'assignment-self', type: 'SELF', revieweeName: 'Sara Gil' },
  { assignmentId: 'assignment-peer', type: 'PEER', revieweeName: 'Lucía Martín' },
] as const;

type Person = (typeof PEOPLE)[number];

export const createFakeAssessmentApi = (): AssessmentApi => {
  const answers = new Map<string, Answer>();
  const submitted = new Set<string>();

  const answersOf = (assignmentId: string): Answer[] =>
    [...answers.values()].filter((answer) => answer.assignmentId === assignmentId);

  const toTask = (person: Person): MyAssignmentTaskView => {
    const answeredCount = answersOf(person.assignmentId).length;
    return {
      ...person,
      answeredCount,
      questionCount: QUESTIONS.length,
      status: answeredCount === 0 ? 'NOT_STARTED' : 'IN_PROGRESS',
    };
  };

  const toForm = (person: Person): AssessmentFormView => {
    const saved = answersOf(person.assignmentId);
    const firstOpen = QUESTIONS.findIndex((q) => !saved.some((a) => a.questionId === q.id));
    return {
      ...person,
      ...REVIEW,
      deadline: DEADLINE,
      ...(person.type === 'PEER' ? { anonymousToName: 'Lucía' } : {}),
      questions: QUESTIONS,
      answers: saved,
      resumeIndex: firstOpen === -1 ? QUESTIONS.length - 1 : firstOpen,
    };
  };

  return {
    getMyAssignments: async () => {
      const tasks = PEOPLE.filter((p) => !submitted.has(p.assignmentId)).map(toTask);
      const card = {
        ...REVIEW,
        reviewId: 'review-1',
        windowCloses: DEADLINE,
        pendingCount: tasks.length,
        tasks,
      };
      return ok({ reviews: tasks.length > 0 ? [card] : [] });
    },
    getAssessment: async ({ assignmentId }) => {
      const person = PEOPLE.find((p) => p.assignmentId === assignmentId);
      return person ? ok(toForm(person)) : fail('NOT_FOUND', 'Assignment not found');
    },
    saveAnswer: async (request) => {
      const id = `${request.assignmentId}:${request.questionId}`;
      const answer: Answer = { ...request, id, updatedAt: new Date().toISOString() };
      answers.set(id, answer);
      return ok(answer);
    },
    submitAssignment: async ({ assignmentId }) => {
      if (answersOf(assignmentId).length < QUESTIONS.length) {
        return fail('VALIDATION_ERROR', 'Answer every question before submitting');
      }
      submitted.add(assignmentId);
      return ok({ assignmentId, status: 'SUBMITTED' });
    },
  };
};
