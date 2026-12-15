import { handler as getAssessment } from '../../../answer/resolvers/getAssessment';
import { handler as getMyAssignments } from '../../../answer/resolvers/getMyAssignments';
import { handler as saveAnswer } from '../../../answer/resolvers/saveAnswer';
import { handler as submitAssignment } from '../../../answer/resolvers/submitAssignment';
import { sqlAnswerRepository } from '../../../answer/infrastructure/sqlAnswerRepository';
import { sqlReviewerAssignmentRepository } from '../../../answer/infrastructure/sqlReviewerAssignmentRepository';
import { sqlEvidenceRepository } from '../../../evidence/infrastructure/sqlEvidenceRepository';
import { handler as verifyEvidenceLink } from '../../../evidence/resolvers/verifyEvidenceLink';
import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { findPeerAuthorLeak } from '../../../shared/anonymity';
import type { Answer, Assignment, Evidence } from '../../../shared/types';
import { forgeLlmRovoGateway } from '../../infrastructure/forgeLlmRovoGateway';
import { jiraEvidenceSource } from '../../infrastructure/jiraEvidenceSource';
import { handler as suggestEvidence } from '../suggestEvidence';
import { handler as suggestEvidenceAction } from '../suggestEvidenceAction';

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
    listQuestions: async () =>
      [1, 2].map((order) => ({
        id: `q-${order}`,
        reviewId: 'review-1',
        order,
        title: 'Execution',
        competency: 'Execution',
        scaleMin: 1,
        scaleMax: 5,
      })),
  },
}));
jest.mock('../../../answer/infrastructure/participantNameReader', () => ({
  participantNameReader: {
    listDisplayNames: async () =>
      new Map([
        ['acc-reviewee', 'Lucia Perez'],
        ['acc-peer', 'Marta Ruiz'],
      ]),
  },
}));
jest.mock('../../../answer/infrastructure/sqlAnswerRepository', () => ({
  sqlAnswerRepository: {
    listAnswers: jest.fn(),
    countAnswersByAssignmentIds: jest.fn(),
    saveAnswer: jest.fn(),
  },
}));
jest.mock('../../../answer/infrastructure/sqlPendingWorkRepository', () => ({
  sqlPendingWorkRepository: {
    countPending: jest.fn(async () => 0),
    listUndismissedClosedReviews: jest.fn(async () => []),
    dismissClosedReview: jest.fn(async () => undefined),
  },
}));
jest.mock('../../../answer/infrastructure/sqlReviewerAssignmentRepository', () => ({
  sqlReviewerAssignmentRepository: {
    findAssignment: jest.fn(),
    listByReviewer: jest.fn(),
    updateStatus: jest.fn(),
  },
}));
jest.mock('../../../evidence/infrastructure/sqlEvidenceRepository', () => ({
  sqlEvidenceRepository: { listByAnswerIds: jest.fn(), replaceForAnswer: jest.fn() },
}));
jest.mock('../../infrastructure/jiraEvidenceSource', () => ({
  jiraEvidenceSource: { type: 'JIRA', searchItems: jest.fn(), findByUrl: jest.fn() },
}));
jest.mock('../../infrastructure/evidenceSources', () => ({
  evidenceSources: [jest.requireMock('../../infrastructure/jiraEvidenceSource').jiraEvidenceSource],
}));
jest.mock('../../infrastructure/forgeLlmRovoGateway', () => ({
  forgeLlmRovoGateway: { suggestEvidence: jest.fn() },
}));

const URL_IN_PERIOD = 'https://site.atlassian.net/browse/FV-1';

const assignment: Assignment = {
  id: 'as-1',
  reviewId: 'review-1',
  revieweeId: 'acc-reviewee',
  reviewerId: 'acc-peer',
  type: 'PEER',
  peerLabel: 'A',
  status: 'IN_PROGRESS',
};
const answers: Answer[] = [1, 2].map((order) => ({
  id: `an-${order}`,
  assignmentId: 'as-1',
  questionId: `q-${order}`,
  rating: 3,
  updatedAt: '2027-04-02T00:00:00.000Z',
}));
const stored: Evidence = {
  id: 'ev-1',
  answerId: 'an-1',
  type: 'JIRA',
  externalId: 'FV-1',
  title: 'Ship it',
  url: URL_IN_PERIOD,
  suggestedByRovo: true,
};
/** Extra adapter fields must never reach a response. */
const candidate = {
  type: 'JIRA' as const,
  externalId: 'FV-1',
  title: 'Ship it',
  url: URL_IN_PERIOD,
  activityDates: ['2027-02-01'],
  author: 'acc-peer',
  accountId: 'acc-reviewee',
};

type Handler = typeof saveAnswer;
type ResolverCall = readonly [string, Handler, Record<string, unknown>];

const resolverCalls: readonly ResolverCall[] = [
  ['getAssessment', getAssessment, { assignmentId: 'as-1' }],
  [
    'saveAnswer',
    saveAnswer,
    {
      assignmentId: 'as-1',
      questionId: 'q-1',
      rating: 5,
      evidence: [{ url: URL_IN_PERIOD, suggestedByRovo: true }],
    },
  ],
  ['submitAssignment', submitAssignment, { assignmentId: 'as-1' }],
  [
    'suggestEvidence',
    suggestEvidence,
    { reviewId: 'review-1', assignmentId: 'as-1', questionId: 'q-1' },
  ],
  ['verifyEvidenceLink', verifyEvidenceLink, { assignmentId: 'as-1', url: URL_IN_PERIOD }],
];

const invoke = (
  handler: Handler,
  functionKey: string,
  payload: Record<string, unknown>,
): Promise<unknown> =>
  handler({ call: { functionKey, payload }, context: {} } as Parameters<Handler>[0]);

const actAs = (accountId: string): void => {
  jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockResolvedValue({ accountId, groups: [] });
};

/** Every entry point of the block, as the legitimate peer reviewer. */
const entryPoints = (): readonly (() => Promise<unknown>)[] => {
  actAs('acc-peer');
  const context = { principal: { accountId: 'acc-peer' } };
  return [
    ...resolverCalls.map(
      ([name, handler, payload]) =>
        () =>
          invoke(handler, name, payload),
    ),
    () => invoke(getMyAssignments, 'getMyAssignments', {}),
    () => suggestEvidenceAction({ questionId: 'q-1' }, context),
    () => suggestEvidenceAction({}, context),
  ];
};

const logged = (): string => JSON.stringify(jest.mocked(console.error).mock.calls);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(sqlReviewerAssignmentRepository.findAssignment).mockResolvedValue(assignment);
  jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockResolvedValue([assignment]);
  jest.mocked(sqlAnswerRepository.listAnswers).mockResolvedValue(answers);
  jest.mocked(sqlAnswerRepository.countAnswersByAssignmentIds).mockResolvedValue(new Map());
  jest.mocked(sqlAnswerRepository.saveAnswer).mockImplementation(async (answer) => answer);
  jest.mocked(sqlEvidenceRepository.listByAnswerIds).mockResolvedValue([stored]);
  jest.mocked(jiraEvidenceSource.searchItems).mockResolvedValue([candidate]);
  jest.mocked(jiraEvidenceSource.findByUrl).mockResolvedValue({ kind: 'FOUND', candidate });
  jest.mocked(forgeLlmRovoGateway.suggestEvidence).mockResolvedValue('{"refs":["e1"]}');
});
afterEach(() => jest.restoreAllMocks());

describe('D-03 audit of the assessment, evidence and Rovo entry points', () => {
  it('returns no accountId and no author field', async () => {
    for (const call of entryPoints()) {
      const result = await call();

      expect(result).toMatchObject({ ok: true });
      expect(findPeerAuthorLeak(result)).toBeUndefined();
      expect(JSON.stringify(result)).not.toMatch(/acc-|reviewerId|accountId|answerId/);
    }
    expect(logged()).not.toMatch(/acc-/);
  });

  it('logs no accountId when adapters fail with errors that carry one', async () => {
    const failure = new Error('failed for acc-peer reviewing acc-reviewee');
    jest.mocked(sqlReviewerAssignmentRepository.findAssignment).mockRejectedValue(failure);
    jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockRejectedValue(failure);

    for (const call of entryPoints()) {
      const result = await call();

      expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
      expect(JSON.stringify(result)).not.toMatch(/acc-/);
    }
    expect(console.error).toHaveBeenCalled();
    expect(logged()).not.toMatch(/acc-/);
  });

  it('logs no accountId when the evidence source and the LLM fail', async () => {
    const failure = new Error('acc-reviewee');
    jest.mocked(forgeLlmRovoGateway.suggestEvidence).mockRejectedValue(failure);
    jest.mocked(jiraEvidenceSource.findByUrl).mockRejectedValue(failure);
    jest.mocked(sqlEvidenceRepository.listByAnswerIds).mockResolvedValue([]);

    for (const call of entryPoints()) {
      expect(JSON.stringify(await call())).not.toMatch(/acc-/);
    }
    expect(console.error).toHaveBeenCalled();
    expect(logged()).not.toMatch(/acc-/);
  });

  it.each(resolverCalls)('%s forbids another reviewer', async (name, handler, payload) => {
    actAs('acc-intruder');

    const result = await invoke(handler, name, { ...payload, actorAccountId: 'acc-peer' });

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(jiraEvidenceSource.searchItems).not.toHaveBeenCalled();
    expect(jiraEvidenceSource.findByUrl).not.toHaveBeenCalled();
    expect(sqlEvidenceRepository.replaceForAnswer).not.toHaveBeenCalled();
  });

  it.each([{ assignmentId: 'as-1' }, { reviewId: 'review-1', questionId: 'q-1' }])(
    'the action gives nothing of another reviewer (%o)',
    async (inputs) => {
      actAs('acc-intruder');
      jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockResolvedValue([]);

      const result = await suggestEvidenceAction(
        { ...inputs, actorAccountId: 'acc-peer' },
        { principal: { accountId: 'acc-intruder' } },
      );

      expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
      expect(jiraEvidenceSource.searchItems).not.toHaveBeenCalled();
    },
  );

  it('the action answers the same for a foreign and an unknown assignment', async () => {
    actAs('acc-intruder');
    const own = { ...assignment, id: 'as-own', reviewerId: 'acc-intruder' };
    jest.mocked(sqlReviewerAssignmentRepository.listByReviewer).mockResolvedValue([own]);
    const ask = (assignmentId: string): Promise<unknown> =>
      suggestEvidenceAction({ assignmentId }, { principal: { accountId: 'acc-intruder' } });

    const foreign = await ask('as-1');

    expect(foreign).toMatchObject({ ok: true, value: { choices: expect.any(Array) } });
    expect(await ask('as-unknown')).toStrictEqual(foreign);
    expect(JSON.stringify(foreign)).not.toMatch(/acc-|as-1"/);
    expect(jiraEvidenceSource.searchItems).not.toHaveBeenCalled();
  });

  it('the action never takes the actor from its inputs', async () => {
    const result = await suggestEvidenceAction(
      { accountId: 'acc-peer', context: { accountId: 'acc-peer' } },
      {},
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlReviewerAssignmentRepository.listByReviewer).not.toHaveBeenCalled();
  });

  it('the action refuses a context actor who is not the calling user', async () => {
    actAs('acc-intruder');

    const result = await suggestEvidenceAction(
      { assignmentId: 'as-1' },
      { principal: { accountId: 'acc-peer' } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlReviewerAssignmentRepository.listByReviewer).not.toHaveBeenCalled();
    expect(jiraEvidenceSource.searchItems).not.toHaveBeenCalled();
  });

  it('the action refuses when the calling user cannot be read', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValue(new Error('no user'));

    const result = await suggestEvidenceAction(
      { assignmentId: 'as-1' },
      { principal: { accountId: 'acc-peer' } },
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlReviewerAssignmentRepository.listByReviewer).not.toHaveBeenCalled();
  });
});
