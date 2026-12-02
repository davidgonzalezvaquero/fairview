import { runMigrations } from '../../../shared/infrastructure/sql/migration';
import { jiraIdentityProvider } from '../../infrastructure/jiraIdentityProvider';
import { handler } from '../getCurrentUser';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../infrastructure/sqlAppConfigStore', () => ({ sqlAppConfigStore: {} }));
jest.mock('../../infrastructure/sqlParticipantRoleRepository', () => ({
  sqlParticipantRoleRepository: {},
}));

type InvokeRequest = Parameters<typeof handler>[0];

const invoke = async (): Promise<unknown> =>
  handler({ call: { functionKey: 'getCurrentUser', payload: {} }, context: {} } as InvokeRequest);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});

afterEach(() => {
  jest.restoreAllMocks();
});

describe('getCurrentUser resolver', () => {
  it('answers NOT_READY while the migrations fail, so the client retries', async () => {
    jest.mocked(runMigrations).mockRejectedValueOnce(new Error('QUERY_TIMED_OUT'));

    await expect(invoke()).resolves.toEqual({
      ok: false,
      error: { code: 'NOT_READY', message: 'Fairview is still getting ready' },
    });
    expect(jiraIdentityProvider.getCurrentIdentity).not.toHaveBeenCalled();
  });

  it('answers INTERNAL_ERROR when the identity read fails', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValueOnce(new Error('boom'));

    await expect(invoke()).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });
});
