import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { findPeerAuthorLeak } from '../../../shared/anonymity';
import { sqlInsightReviewRepository } from '../../infrastructure/sqlInsightReviewRepository';
import { handler } from '../listTeamReviews';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../../identity/infrastructure/sqlAppConfigStore', () => ({
  sqlAppConfigStore: {
    getHrAccess: jest.fn(async () => ({ hrGroups: ['hr-group'], includeJiraAdmins: false })),
  },
}));
jest.mock('../../infrastructure/sqlInsightReviewRepository', () => ({
  sqlInsightReviewRepository: { listReviewsManagedBy: jest.fn() },
}));

const invoke = (): Promise<unknown> =>
  handler({
    call: { functionKey: 'listTeamReviews', payload: {} },
    context: {},
  } as Parameters<typeof handler>[0]);

const review = {
  id: 'r1',
  name: 'Q1',
  status: 'OPEN' as const,
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
};

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest
    .mocked(jiraIdentityProvider.getCurrentIdentity)
    .mockResolvedValue({ accountId: 'acc-boss', groups: [] });
  jest.mocked(sqlInsightReviewRepository.listReviewsManagedBy).mockResolvedValue([review]);
});
afterEach(() => jest.restoreAllMocks());

describe('listTeamReviews resolver', () => {
  it('lists the reviews the viewer manages, also for an HR admin, without accountIds', async () => {
    jest
      .mocked(jiraIdentityProvider.getCurrentIdentity)
      .mockResolvedValue({ accountId: 'acc-hr', groups: ['hr-group'] });

    const result = await invoke();

    expect(sqlInsightReviewRepository.listReviewsManagedBy).toHaveBeenCalledWith('acc-hr');
    expect(result).toEqual({
      ok: true,
      value: [
        { id: 'r1', name: 'Q1', periodFrom: '2027-01-01', periodTo: '2027-03-31', status: 'OPEN' },
      ],
    });
    expect(findPeerAuthorLeak(result)).toBeUndefined();
  });

  it('returns INTERNAL_ERROR instead of throwing when the repository fails', async () => {
    jest
      .mocked(sqlInsightReviewRepository.listReviewsManagedBy)
      .mockRejectedValue(new Error('SQL failed'));

    await expect(invoke()).resolves.toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
  });
});
