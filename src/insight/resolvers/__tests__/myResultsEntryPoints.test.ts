import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { dataset, idOf, review } from '../../domain/services/__fixtures__/insightFakes';
import { sqlInsightDataReader } from '../../infrastructure/sqlInsightDataReader';
import { sqlInsightReviewRepository } from '../../infrastructure/sqlInsightReviewRepository';
import { sqlParticipantListReader } from '../../infrastructure/sqlParticipantListReader';
import { handler as getMyResultDetail } from '../getMyResultDetail';
import { handler as getMyResults } from '../getMyResults';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../infrastructure/sqlParticipantListReader', () => ({
  sqlParticipantListReader: { listParticipants: jest.fn(), listParticipantsByReviews: jest.fn() },
}));
jest.mock('../../infrastructure/sqlInsightReviewRepository', () => ({
  sqlInsightReviewRepository: {
    getReview: jest.fn(),
    listQuestions: jest.fn(),
    listReviewsByStatus: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlInsightDataReader', () => ({
  sqlInsightDataReader: {
    loadReviewData: jest.fn(),
    loadReviewsData: jest.fn(),
    listSelfEvidence: jest.fn(),
    countPeerEvidenceItems: jest.fn(),
  },
}));
// The composition root also builds the LLM gateway, which needs the Forge runtime.
jest.mock('../../../rovo/infrastructure/forgeLlmInsightsGateway', () => ({
  forgeLlmInsightsGateway: {},
}));

const data = dataset({ n: 1, submittedPeers: 0 });

const handlers = { getMyResults, getMyResultDetail };

const invoke = async (
  functionKey: keyof typeof handlers,
  payload: Record<string, unknown>,
): Promise<unknown> =>
  handlers[functionKey]({ call: { functionKey, payload }, context: {} } as Parameters<
    typeof getMyResults
  >[0]);

const signInAs = (accountId: string): void => {
  jest
    .mocked(jiraIdentityProvider.getCurrentIdentity)
    .mockResolvedValue({ accountId } as Awaited<
      ReturnType<typeof jiraIdentityProvider.getCurrentIdentity>
    >);
};

let errorLog: jest.SpyInstance;

beforeEach(() => {
  errorLog = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  signInAs(idOf(1));
  jest.mocked(sqlParticipantListReader.listParticipants).mockResolvedValue(data.participants);
  jest
    .mocked(sqlParticipantListReader.listParticipantsByReviews)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data.participants])));
  jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockResolvedValue([review]);
  jest.mocked(sqlInsightReviewRepository.getReview).mockResolvedValue(review);
  jest.mocked(sqlInsightReviewRepository.listQuestions).mockResolvedValue([]);
  jest.mocked(sqlInsightDataReader.loadReviewData).mockResolvedValue(data);
  jest
    .mocked(sqlInsightDataReader.loadReviewsData)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data])));
  jest.mocked(sqlInsightDataReader.listSelfEvidence).mockResolvedValue([]);
});

afterEach(() => errorLog.mockRestore());

describe('My results entry points', () => {
  it('takes the actor from the context, never from the payload', async () => {
    signInAs(idOf(9));

    await expect(invoke('getMyResults', { actorAccountId: idOf(1) })).resolves.toEqual({
      ok: true,
      value: { results: [] },
    });
    await expect(
      invoke('getMyResultDetail', { reviewId: 'r1', actorAccountId: idOf(1) }),
    ).resolves.toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });

  it('serves the participant and rejects a payload without reviewId', async () => {
    await expect(invoke('getMyResultDetail', { reviewId: 'r1' })).resolves.toMatchObject({
      ok: true,
      value: { reviewId: 'r1', peersHidden: true, evidenceItems: 0 },
    });
    await expect(invoke('getMyResultDetail', {})).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it.each(['getMyResults', 'getMyResultDetail'] as const)(
    '%s returns an error without throwing or logging ids',
    async (functionKey) => {
      jest
        .mocked(sqlParticipantListReader.listParticipants)
        .mockRejectedValue(new Error(`boom ${idOf(1)}`));
      jest
        .mocked(sqlParticipantListReader.listParticipantsByReviews)
        .mockRejectedValue(new Error(`boom ${idOf(1)}`));

      await expect(invoke(functionKey, { reviewId: 'r1' })).resolves.toEqual({
        ok: false,
        error: { code: 'INTERNAL_ERROR', message: 'Unable to load your results' },
      });
      expect(errorLog).toHaveBeenCalled();
      expect(JSON.stringify(errorLog.mock.calls)).not.toContain(idOf(1));
    },
  );
});
