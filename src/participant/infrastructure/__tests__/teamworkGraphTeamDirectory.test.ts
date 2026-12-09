import { teamworkGraphTeamDirectory } from '../teamworkGraphTeamDirectory';

const mockRequestTeamworkGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: {
    asUser: () => ({ requestTeamworkGraph: mockRequestTeamworkGraph }),
  },
}));

const respond = (body: unknown) => ({ json: async () => body });

const page = (nodes: readonly unknown[], endCursor?: string) => ({
  edges: nodes.map((node) => ({ node })),
  pageInfo: { hasNextPage: Boolean(endCursor), endCursor: endCursor ?? null },
});

const teamRow = (
  id: string,
  displayName: string,
  smallAvatarImageUrl?: string,
  description?: string,
) => ({
  columns: [
    { key: 'team', value: { data: { id, displayName, smallAvatarImageUrl, description } } },
  ],
});

const teamsPage = (nodes: readonly unknown[], endCursor?: string) =>
  respond({ data: { customQuery: page(nodes, endCursor) } });

const membersPage = (nodes: readonly unknown[], endCursor?: string) =>
  respond({ data: { atlassianTeamMembers: page(nodes, endCursor) } });

describe('teamworkGraphTeamDirectory', () => {
  beforeEach(() => mockRequestTeamworkGraph.mockReset());

  it('uses operation names accepted by Teamwork Graph', async () => {
    mockRequestTeamworkGraph
      .mockResolvedValueOnce(teamsPage([]))
      .mockResolvedValueOnce(membersPage([]));

    await teamworkGraphTeamDirectory.listTeams();
    await teamworkGraphTeamDirectory.listTeamMembers(['team-ari']);

    const queries = mockRequestTeamworkGraph.mock.calls.map((call) => call[0] as string);
    expect(queries).toHaveLength(2);
    for (const query of queries) {
      expect(query).toMatch(/\bquery\s+[A-Za-z][A-Za-z0-9]*_[A-Za-z][A-Za-z0-9]+\s*\(/);
    }
  });

  it('lists every team of the site through the registered query, page after page', async () => {
    mockRequestTeamworkGraph
      .mockResolvedValueOnce(teamsPage([teamRow('team-1', 'Atlas')], 'cursor-1'))
      .mockResolvedValueOnce(teamsPage([teamRow('team-2', 'Nova')]));

    await expect(teamworkGraphTeamDirectory.listTeams()).resolves.toEqual([
      { id: 'team-1', name: 'Atlas' },
      { id: 'team-2', name: 'Nova' },
    ]);
    expect(mockRequestTeamworkGraph.mock.calls.map((call) => call[1])).toEqual([
      { queryKey: 'b859d83d-3381-451b-836f-cb26fe862e05', after: null },
      { queryKey: 'b859d83d-3381-451b-836f-cb26fe862e05', after: 'cursor-1' },
    ]);
  });

  it('keeps the team avatar when the graph gives one', async () => {
    mockRequestTeamworkGraph.mockResolvedValueOnce(
      teamsPage([teamRow('team-1', 'Atlas', 'https://example.test/atlas.svg')]),
    );

    await expect(teamworkGraphTeamDirectory.listTeams()).resolves.toEqual([
      { id: 'team-1', name: 'Atlas', avatarUrl: 'https://example.test/atlas.svg' },
    ]);
  });

  it('keeps the team description when the graph gives one and drops a blank one', async () => {
    mockRequestTeamworkGraph.mockResolvedValueOnce(
      teamsPage([
        teamRow('team-1', 'Atlas', undefined, 'Owns the billing platform'),
        teamRow('team-2', 'Nova', undefined, '   '),
      ]),
    );

    await expect(teamworkGraphTeamDirectory.listTeams()).resolves.toEqual([
      { id: 'team-1', name: 'Atlas', description: 'Owns the billing platform' },
      { id: 'team-2', name: 'Nova' },
    ]);
  });

  it('follows the cursor after a page emptied by permission filtering', async () => {
    mockRequestTeamworkGraph
      .mockResolvedValueOnce(teamsPage([], 'cursor-1'))
      .mockResolvedValueOnce(teamsPage([teamRow('team-2', 'Nova')]));

    await expect(teamworkGraphTeamDirectory.listTeams()).resolves.toEqual([
      { id: 'team-2', name: 'Nova' },
    ]);
  });

  it('lists every member of each team, page after page', async () => {
    mockRequestTeamworkGraph
      .mockResolvedValueOnce(membersPage([{ accountId: 'a', name: 'Ana' }], 'cursor-1'))
      .mockResolvedValueOnce(membersPage([{ accountId: 'b', name: 'Ben' }]));

    await expect(teamworkGraphTeamDirectory.listTeamMembers(['team-1'])).resolves.toEqual([
      { accountId: 'a', displayName: 'Ana', teamId: 'team-1' },
      { accountId: 'b', displayName: 'Ben', teamId: 'team-1' },
    ]);
    expect(mockRequestTeamworkGraph.mock.calls[1]?.[1]).toEqual({
      teamAri: 'team-1',
      after: 'cursor-1',
    });
  });

  it('keeps the team order when there are more teams than parallel requests', async () => {
    mockRequestTeamworkGraph.mockImplementation(
      async (_query: string, { teamAri }: { teamAri: string }) =>
        membersPage([{ accountId: `user-${teamAri}`, name: teamAri }]),
    );
    const teamIds = Array.from({ length: 23 }, (_, index) => `team-${index}`);

    const members = await teamworkGraphTeamDirectory.listTeamMembers(teamIds);

    expect(members.map((member) => member.teamId)).toEqual(teamIds);
  });

  it('fails instead of returning a partial list when the pages never end', async () => {
    mockRequestTeamworkGraph.mockResolvedValue(teamsPage([], 'same-cursor'));

    await expect(teamworkGraphTeamDirectory.listTeams()).rejects.toThrow('Too many pages');
  });

  it('fails instead of showing no teams when the query returns nothing', async () => {
    mockRequestTeamworkGraph.mockResolvedValue(respond({ data: { customQuery: null } }));

    await expect(teamworkGraphTeamDirectory.listTeams()).rejects.toThrow(
      'Teamwork Graph returned no data',
    );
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
      mockRequestTeamworkGraph.mockResolvedValue(respond({ errors: [{ message }] }));
      const outcome = teamworkGraphTeamDirectory.listTeams().catch((error) => error);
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

    it('marks other errors with a generic code and does not retry them', async () => {
      const error = await failureOf('Bad query');

      expect(error).toBeInstanceOf(Error);
      expect(error).toMatchObject({ code: 'TWG_customQuery' });
      expect(mockRequestTeamworkGraph).toHaveBeenCalledTimes(1);
    });

    it('marks an error with its GraphQL error type, never its message', async () => {
      mockRequestTeamworkGraph.mockResolvedValue(
        respond({
          errors: [
            {
              message: 'secret',
              path: ['customQuery'],
              extensions: { errorType: 'NOT_FOUND', statusCode: 404 },
            },
          ],
        }),
      );

      await expect(teamworkGraphTeamDirectory.listTeams()).rejects.toMatchObject({
        code: 'TWG_customQuery_NOT_FOUND_404',
      });
    });

    it('marks a response without data', async () => {
      mockRequestTeamworkGraph.mockResolvedValue(respond({}));

      await expect(teamworkGraphTeamDirectory.listTeams()).rejects.toMatchObject({
        code: 'TWG_NO_DATA',
      });
    });
  });
});
