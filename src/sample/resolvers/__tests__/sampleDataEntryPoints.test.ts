import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { createSampleDataDependencies } from '../../infrastructure/dependencies';
import { handler as addSampleData } from '../addSampleData';
import { handler as getSampleDataStatus } from '../getSampleDataStatus';
import { handler as removeSampleData } from '../removeSampleData';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../infrastructure/dependencies', () => ({
  createSampleDataDependencies: jest.fn(),
}));

const handlers = { getSampleDataStatus, addSampleData, removeSampleData };
type Handler = typeof getSampleDataStatus;

const invoke = async (
  functionKey: keyof typeof handlers,
  payload: Record<string, unknown> = {},
): Promise<{ ok: boolean; error?: { code: string; message: string }; value?: unknown }> =>
  (await handlers[functionKey]({
    call: { functionKey, payload },
    context: {},
  } as Parameters<Handler>[0])) as {
    ok: boolean;
    error?: { code: string; message: string };
    value?: unknown;
  };

const signInAs = (identity: {
  accountId: string;
  isJiraAdmin: boolean;
  isHrAdmin?: boolean;
}): void => {
  jest
    .mocked(jiraIdentityProvider.getCurrentIdentity)
    .mockResolvedValue(
      identity as Awaited<ReturnType<typeof jiraIdentityProvider.getCurrentIdentity>>,
    );
};

const samples = {
  insertSet: jest.fn(),
  countSampleReviews: jest.fn(),
  removeAll: jest.fn(),
  removeByIds: jest.fn(),
};
const directory = { listTeams: jest.fn(), listTeamMembers: jest.fn() };

let errorLog: jest.SpyInstance;

beforeEach(() => {
  jest.resetAllMocks();
  errorLog = jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest
    .mocked(createSampleDataDependencies)
    .mockReturnValue({ samples, directory } as unknown as ReturnType<
      typeof createSampleDataDependencies
    >);
});

afterEach(() => errorLog.mockRestore());

describe.each(['getSampleDataStatus', 'addSampleData', 'removeSampleData'] as const)(
  '%s',
  (name) => {
    it('rejects an HR admin who is not a Jira administrator', async () => {
      signInAs({ accountId: 'hr', isJiraAdmin: false, isHrAdmin: true });
      const result = await invoke(name, { teamIds: ['team-1'] });
      expect(result.error?.code).toBe('FORBIDDEN');
      expect(samples.removeAll).not.toHaveBeenCalled();
      expect(samples.insertSet).not.toHaveBeenCalled();
    });

    it('rejects a participant', async () => {
      signInAs({ accountId: 'p1', isJiraAdmin: false });
      expect((await invoke(name, { teamIds: ['team-1'] })).error?.code).toBe('FORBIDDEN');
    });

    it('returns an error and logs it when the identity check throws', async () => {
      jest
        .mocked(jiraIdentityProvider.getCurrentIdentity)
        .mockRejectedValue(new Error('boom acc-1'));
      const result = await invoke(name, { teamIds: ['team-1'] });
      expect(result.error?.code).toBe('INTERNAL_ERROR');
      expect(errorLog).toHaveBeenCalled();
      expect(JSON.stringify(errorLog.mock.calls)).not.toContain('acc-1');
    });
  },
);

describe('getSampleDataStatus', () => {
  it('lists teams with 4 or more people for a Jira administrator', async () => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    directory.listTeams.mockResolvedValue([{ id: 't1', name: 'Alpha' }]);
    directory.listTeamMembers.mockResolvedValue(
      ['a', 'b', 'c', 'd'].map((accountId) => ({ teamId: 't1', accountId })),
    );
    samples.countSampleReviews.mockResolvedValue(2);
    const result = await invoke('getSampleDataStatus');
    expect(result).toEqual({
      ok: true,
      value: {
        teams: [{ id: 't1', name: 'Alpha', memberCount: 4 }],
        minTeamSize: 4,
        maxTeams: 5,
        maxPeople: 20,
        sampleReviewCount: 2,
      },
    });
  });

  it('does not throw when reading fails', async () => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    directory.listTeams.mockRejectedValue(new Error('down'));
    const result = await invoke('getSampleDataStatus');
    expect(result.error?.code).toBe('INTERNAL_ERROR');
    expect(errorLog).toHaveBeenCalled();
  });
});

describe('addSampleData', () => {
  it.each([
    {},
    { teamIds: 5 },
    { teamIds: [] },
    { teamIds: ['  '] },
    { teamIds: [1] },
    { teamIds: null },
    { teamId: 'team-1' },
  ])('rejects an invalid payload %j', async (payload) => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    const result = await invoke('addSampleData', payload);
    expect(result.error?.code).toBe('VALIDATION_ERROR');
    expect(directory.listTeams).not.toHaveBeenCalled();
    expect(errorLog).toHaveBeenCalled();
  });

  it('returns VALIDATION_ERROR for an unknown team', async () => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    directory.listTeams.mockResolvedValue([]);
    const result = await invoke('addSampleData', { teamIds: ['nope'] });
    expect(result.error?.code).toBe('VALIDATION_ERROR');
    expect(samples.insertSet).not.toHaveBeenCalled();
  });
});

describe('removeSampleData', () => {
  it('removes every sample for a Jira administrator', async () => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    samples.removeAll.mockResolvedValue(4);
    expect(await invoke('removeSampleData')).toEqual({ ok: true, value: { reviewsRemoved: 4 } });
  });

  it('does not throw when the delete fails', async () => {
    signInAs({ accountId: 'admin', isJiraAdmin: true });
    samples.removeAll.mockRejectedValue(new Error('sql'));
    const result = await invoke('removeSampleData');
    expect(result.error?.code).toBe('INTERNAL_ERROR');
    expect(errorLog).toHaveBeenCalled();
  });
});
