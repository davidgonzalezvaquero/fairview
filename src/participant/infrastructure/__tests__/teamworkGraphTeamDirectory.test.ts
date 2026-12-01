import { teamworkGraphTeamDirectory } from '../teamworkGraphTeamDirectory';

const mockRequestTeamworkGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: {
    asUser: () => ({ requestTeamworkGraph: mockRequestTeamworkGraph }),
  },
}));

const emptyResponse = {
  json: async () => ({
    data: {
      atlassianUserInTeams: { edges: [] },
      atlassianTeamMembers: { edges: [] },
    },
  }),
};

describe('teamworkGraphTeamDirectory queries', () => {
  beforeEach(() => {
    mockRequestTeamworkGraph.mockReset();
    mockRequestTeamworkGraph.mockResolvedValue(emptyResponse);
  });

  it('uses operation names accepted by Teamwork Graph', async () => {
    await teamworkGraphTeamDirectory.listTeamsForUser('account-id');
    await teamworkGraphTeamDirectory.listTeamMembers(['team-ari']);

    const queries = mockRequestTeamworkGraph.mock.calls.map((call) => call[0] as string);
    expect(queries).toHaveLength(2);
    for (const query of queries) {
      expect(query).toMatch(/\bquery\s+[A-Za-z][A-Za-z0-9]*_[A-Za-z][A-Za-z0-9]+\s*\(/);
    }
  });

  it('leaves managers unresolved without querying the graph (D-04)', async () => {
    await expect(teamworkGraphTeamDirectory.listManagers(['a', 'b'])).resolves.toEqual([
      { accountId: 'a' },
      { accountId: 'b' },
    ]);
    expect(mockRequestTeamworkGraph).not.toHaveBeenCalled();
  });

  describe('errors', () => {
    const failureOf = async (message: string): Promise<unknown> => {
      mockRequestTeamworkGraph.mockResolvedValue({
        json: async () => ({ errors: [{ message }] }),
      });
      const outcome = teamworkGraphTeamDirectory.listTeamsForUser('abc').catch((error) => error);
      await jest.runAllTimersAsync();
      return outcome;
    };

    beforeEach(() => jest.useFakeTimers());
    afterEach(() => jest.useRealTimers());

    it('marks the organization error that survives every retry, so the log tells it apart', async () => {
      const error = await failureOf('User is not permitted to query this organization');

      expect(error).toMatchObject({ code: 'TWG_NOT_PERMITTED' });
      expect(mockRequestTeamworkGraph).toHaveBeenCalledTimes(7);
    });

    it('leaves other errors unmarked', async () => {
      const error = await failureOf('Bad query');

      expect(error).toBeInstanceOf(Error);
      expect(error).not.toHaveProperty('code');
      expect(mockRequestTeamworkGraph).toHaveBeenCalledTimes(1);
    });
  });

  it('sends the user ARI when listing teams', async () => {
    await teamworkGraphTeamDirectory.listTeamsForUser('557058:example');

    expect(mockRequestTeamworkGraph).toHaveBeenCalledWith(
      expect.any(String),
      { userId: 'ari:cloud:identity::user/557058:example' },
      undefined,
      undefined,
    );
  });
});
