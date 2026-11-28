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
