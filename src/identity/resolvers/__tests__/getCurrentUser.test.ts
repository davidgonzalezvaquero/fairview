import { runMigrations } from '../../../shared/infrastructure/sql/migration';
import {
  JiraUnavailableError,
  jiraIdentityProvider,
} from '../../infrastructure/jiraIdentityProvider';
import { sqlPendingWorkRepository } from '../../../answer/infrastructure/sqlPendingWorkRepository';
import { handler } from '../getCurrentUser';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../infrastructure/jiraIdentityProvider', () => {
  class JiraUnavailableError extends Error {
    readonly code = 'JIRA_HTTP_404';
  }
  return { JiraUnavailableError, jiraIdentityProvider: { getCurrentIdentity: jest.fn() } };
});
jest.mock('../../../answer/infrastructure/sqlPendingWorkRepository', () => ({
  sqlPendingWorkRepository: { countPending: jest.fn(async () => 3) },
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
  const identity = { accountId: 'acc-me', groups: [] };
  const mockResolved = (): void => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockResolvedValueOnce(identity);
    const config = jest.requireMock('../../infrastructure/sqlAppConfigStore') as {
      sqlAppConfigStore: Record<string, unknown>;
    };
    config.sqlAppConfigStore.getHrAccess = jest.fn(async () => ({
      hrGroups: [],
      includeJiraAdmins: true,
    }));
    const roles = jest.requireMock('../../infrastructure/sqlParticipantRoleRepository') as {
      sqlParticipantRoleRepository: Record<string, unknown>;
    };
    roles.sqlParticipantRoleRepository.findRoles = jest.fn(async () => []);
  };

  it('returns the number of pending tasks for the menu badge', async () => {
    mockResolved();
    jest.spyOn(console, 'info').mockImplementation(() => undefined);

    await expect(invoke()).resolves.toMatchObject({ ok: true, value: { pendingCount: 3 } });
  });

  it('still returns the menu, without a count, when the count fails', async () => {
    mockResolved();
    jest.spyOn(console, 'info').mockImplementation(() => undefined);
    jest.mocked(sqlPendingWorkRepository.countPending).mockRejectedValueOnce(new Error('boom'));

    await expect(invoke()).resolves.toMatchObject({
      ok: true,
      value: { pendingCount: 0, menu: ['pendingReviews', 'myResults'] },
    });
  });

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

  it('answers JIRA_UNAVAILABLE with the approved text when Jira does not answer', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValueOnce(
      new JiraUnavailableError(),
    );

    await expect(invoke()).resolves.toEqual({
      ok: false,
      error: {
        code: 'JIRA_UNAVAILABLE',
        message:
          'Fairview needs to be installed in Jira on this site. Ask a site admin to install it in Jira, then try again.',
      },
    });
  });
});
