import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import type { Answer, Assignment } from '../../../shared/types';
import { sqlAnswerRepository } from '../../infrastructure/sqlAnswerRepository';
import { sqlPendingWorkRepository } from '../../infrastructure/sqlPendingWorkRepository';
import { sqlReviewerAssignmentRepository } from '../../infrastructure/sqlReviewerAssignmentRepository';
import { handler as dismissClosedNotice } from '../dismissClosedNotice';
import { handler as getAssessment } from '../getAssessment';
import { handler as getMyAssignments } from '../getMyAssignments';
import { handler as saveAnswer } from '../saveAnswer';
import { handler as submitAssignment } from '../submitAssignment';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../../review/infrastructure/sqlReviewRepository', () => ({
  sqlReviewRepository: {
    getReview: async () => ({
      id: 'review-1',
      name: 'Q1',
      status: 'OPEN',
      periodFrom: '2027-01-01',
      periodTo: '2027-03-31',
      windowOpens: '2027-04-01',
      windowCloses: '2027-04-15',
      teamIds: ['team-1'],
      createdBy: 'acc-hr',
    }),
    listQuestions: async () => [
      {
        id: 'q-1',
        reviewId: 'review-1',
        order: 1,
        title: 'Execution',
        competency: 'Execution',
        scaleMin: 1,
        scaleMax: 5,
      },
    ],
  },
}));
jest.mock('../../infrastructure/participantNameReader', () => ({
  participantNameReader: {
    listDisplayNames: async () => new Map([['acc-reviewee', 'Lucia Perez']]),
  },
}));
jest.mock('../../../evidence/infrastructure/sqlEvidenceRepository', () => ({
  sqlEvidenceRepository: { listByAnswerIds: async () => [], replaceForAnswer: jest.fn() },
}));
jest.mock('../../../rovo/infrastructure/evidenceSources', () => ({ evidenceSources: [] }));
jest.mock('../../infrastructure/sqlAnswerRepository', () => ({
  sqlAnswerRepository: {
    listAnswers: jest.fn(),
    countAnswersByAssignmentIds: jest.fn(),
    saveAnswer: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlPendingWorkRepository', () => ({
  sqlPendingWorkRepository: {
    countPending: jest.fn(),
    listUndismissedClosedReviews: jest.fn(),
    dismissClosedReview: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlReviewerAssignmentRepository', () => ({
  sqlReviewerAssignmentRepository: {
    findAssignment: jest.fn(),
    listByReviewer: jest.fn(),
    updateStatus: jest.fn(),
  },
}));

const assignment: Assignment = {
  id: 'as-1',
  reviewId: 'review-1',
  revieweeId: 'acc-reviewee',
  reviewerId: 'acc-peer',
  type: 'PEER',
  peerLabel: 'A',
  status: 'IN_PROGRESS',
};

const answer: Answer = {
  id: 'an-1',
  assignmentId: 'as-1',
  questionId: 'q-1',
  rating: 3,
  updatedAt: '2027-04-02T00:00:00.000Z',
};

type Handler = typeof saveAnswer;
type Call = readonly [string, Handler, Record<string, unknown>];

const invoke = async (
  handler: Handler,
  functionKey: string,
  payload: Record<string, unknown>,
): Promise<unknown> =>
  handler({ call: { functionKey, payload }, context: {} } as Parameters<Handler>[0]);

const assignmentCalls: readonly Call[] = [
  ['getAssessment', getAssessment, { assignmentId: 'as-1' }],
  ['saveAnswer', saveAnswer, { assignmentId: 'as-1', questionId: 'q-1', rating: 3 }],
  ['submitAssignment', submitAssignment, { assignmentId: 'as-1' }],
];
const allCalls: readonly Call[] = [...assignmentCalls, ['getMyAssignments', getMyAssignments, {}]];

const actAs = (accountId: string): void => {
  jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockResolvedValue({ accountId, groups: [] });
};

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(sqlReviewerAssignmentRepository.findAssignment).mockResolvedValue(assignment);
  jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockResolvedValue([assignment]);
  jest.mocked(sqlAnswerRepository.listAnswers).mockResolvedValue([answer]);
  jest.mocked(sqlAnswerRepository.countAnswersByAssignmentIds).mockResolvedValue(new Map());
  jest.mocked(sqlAnswerRepository.saveAnswer).mockResolvedValue(answer);
  jest.mocked(sqlPendingWorkRepository.listUndismissedClosedReviews).mockResolvedValue([]);
  jest.mocked(sqlPendingWorkRepository.dismissClosedReview).mockResolvedValue(undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('answer resolvers', () => {
  it.each(assignmentCalls)(
    '%s denies another user, even if the payload names the reviewer',
    async (name, handler, payload) => {
      actAs('acc-intruder');

      const result = await invoke(handler, name, { ...payload, actorAccountId: 'acc-peer' });

      expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
      expect(sqlAnswerRepository.saveAnswer).not.toHaveBeenCalled();
      expect(sqlReviewerAssignmentRepository.updateStatus).not.toHaveBeenCalled();
      expect(console.error).toHaveBeenCalled();
    },
  );

  it('getMyAssignments adds the closed-review notices, with the name and no accountId', async () => {
    actAs('acc-peer');
    jest
      .mocked(sqlPendingWorkRepository.listUndismissedClosedReviews)
      .mockResolvedValue([{ reviewId: 'review-0', reviewName: '2026 year-end review' }]);

    const result = await invoke(getMyAssignments, 'getMyAssignments', {});

    expect(result).toMatchObject({
      ok: true,
      value: { closedNotices: [{ reviewId: 'review-0', reviewName: '2026 year-end review' }] },
    });
    expect(JSON.stringify(result)).not.toMatch(/acc-|reviewerId|accountId/i);
  });

  it('dismissClosedNotice stores the notice for the actor, not for the payload user', async () => {
    actAs('acc-peer');

    const result = await invoke(dismissClosedNotice, 'dismissClosedNotice', {
      reviewId: 'review-0',
      actorAccountId: 'acc-other',
    });

    expect(result).toEqual({ ok: true, value: { reviewId: 'review-0' } });
    expect(sqlPendingWorkRepository.dismissClosedReview).toHaveBeenCalledWith(
      'acc-peer',
      'review-0',
      expect.any(String),
    );
  });

  it.each(allCalls)('%s returns no accountId', async (name, handler, payload) => {
    actAs('acc-peer');

    const result = await invoke(handler, name, payload);

    expect(result).toMatchObject({ ok: true });
    expect(JSON.stringify(result)).not.toMatch(/acc-|reviewerId|accountId/i);
  });

  it.each(allCalls)('%s returns err when an adapter fails', async (name, handler, payload) => {
    actAs('acc-peer');
    const failure = new Error('SQL failed');
    jest.mocked(sqlReviewerAssignmentRepository.findAssignment).mockRejectedValue(failure);
    jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockRejectedValue(failure);

    await expect(invoke(handler, name, payload)).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });

  it('returns err when the identity cannot be resolved', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValue(new Error('401'));

    await expect(invoke(getMyAssignments, 'getMyAssignments', {})).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });
});

describe('saveAnswer rejected links', () => {
  it('returns them to the client and keeps them out of the logs', async () => {
    actAs('acc-peer');
    const rejected = 'ftp://example.com/private-note';

    const result = await invoke(saveAnswer, 'saveAnswer', {
      assignmentId: 'as-1',
      questionId: 'q-1',
      rating: 3,
      evidence: [{ url: rejected, suggestedByRovo: false }],
    });

    expect(result).toMatchObject({ ok: false, error: { rejectedUrls: [rejected] } });
    expect(console.error).toHaveBeenCalled();
    expect(JSON.stringify(jest.mocked(console.error).mock.calls)).not.toContain('private-note');
  });
});
