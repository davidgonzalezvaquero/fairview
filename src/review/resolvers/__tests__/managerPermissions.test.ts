import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { handler as closeReview } from '../../../insight/resolvers/closeReview';
import { handler as searchUsers } from '../../../participant/resolvers/searchUsers';
import { handler as getReview } from '../getReview';
import { handler as launchReview } from '../launchReview';
import { handler as removePeer } from '../removePeer';
import { handler as setManager } from '../setManager';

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
jest.mock('../../infrastructure/dependencies', () => ({
  reviewViews: { buildDetail: jest.fn() },
  reviewPeopleRepository: { getPeerReviewId: jest.fn(), removePeer: jest.fn() },
  createSaveReviewDependencies: jest.fn(),
  createSetManagerDependencies: jest.fn(),
}));
jest.mock('../../infrastructure/sqlReviewRepository', () => ({
  sqlReviewRepository: { getReview: jest.fn() },
  sqlReviewLaunchRepository: { getReview: jest.fn(), markLaunched: jest.fn() },
}));
jest.mock('../../../participant/infrastructure/jiraUserSearch', () => ({
  jiraUserSearch: { searchUsers: jest.fn() },
}));
jest.mock('../../../insight/resolvers/dependencies', () => ({
  closeDependencies: {},
  enqueueDependencies: {},
}));

type AnyHandler = (request: never) => Promise<unknown>;

const call = (handler: AnyHandler, functionKey: string, payload: unknown): Promise<unknown> =>
  handler({ call: { functionKey, payload }, context: {} } as never);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  // A manager of the review, who is not in the HR group.
  jest
    .mocked(jiraIdentityProvider.getCurrentIdentity)
    .mockResolvedValue({ accountId: 'acc-boss', groups: ['staff'] });
});
afterEach(() => jest.restoreAllMocks());

describe('a manager who is not HR admin', () => {
  it.each<[string, AnyHandler, unknown]>([
    ['searchUsers', searchUsers, { query: 'ana' }],
    ['setManager', setManager, { reviewId: 'r1', personKey: 'k', managerAccountId: 'acc-x' }],
    ['getReview', getReview, { id: 'r1' }],
    ['removePeer', removePeer, { assignmentId: 'a1' }],
    ['launchReview', launchReview, { reviewId: 'r1' }],
    ['closeReview', closeReview, { reviewId: 'r1' }],
  ])('is rejected by %s with FORBIDDEN', async (name, handler, payload) => {
    await expect(call(handler, name, payload)).resolves.toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });
});

describe('searchUsers and setManager for an HR admin', () => {
  beforeEach(() => {
    jest
      .mocked(jiraIdentityProvider.getCurrentIdentity)
      .mockResolvedValue({ accountId: 'acc-hr', groups: ['hr-group'] });
  });

  it('searchUsers answers VALIDATION_ERROR when the query is not a string', async () => {
    await expect(call(searchUsers, 'searchUsers', { query: 5 })).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it.each([
    [{ reviewId: 'r1', personKey: 'k' }],
    [{ reviewId: 'r1', personKey: 'k', managerAccountId: 7 }],
    [{ reviewId: 1, personKey: 'k', managerAccountId: null }],
  ])('setManager answers VALIDATION_ERROR for a malformed payload %p', async (payload) => {
    await expect(call(setManager, 'setManager', payload)).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });
});
