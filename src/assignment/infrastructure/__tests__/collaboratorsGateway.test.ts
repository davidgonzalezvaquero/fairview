import { teamworkGraphCollaboratorsGateway } from '../collaboratorsGateway';

const mockRequestJira = jest.fn();
const mockRequestConfluence = jest.fn();
const mockRequestTeamworkGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: {
    asUser: () => ({
      requestJira: mockRequestJira,
      requestConfluence: mockRequestConfluence,
      requestTeamworkGraph: mockRequestTeamworkGraph,
    }),
  },
  route: (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce((url, part, index) => `${url}${part}${String(values[index] ?? '')}`, ''),
}));

const json = (body: unknown): Record<string, unknown> => ({
  ok: true,
  status: 200,
  json: async () => body,
});
const user = (accountId: string): { accountId: string } => ({ accountId });
const comment = (author: string, created: string): Record<string, unknown> => ({
  author: user(author),
  created,
});

const input = {
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  revieweeId: 'r',
  candidateIds: ['r', 'c', 'd'],
};

const givenActivity = (): void => {
  mockRequestJira.mockImplementation(async (path: string) => {
    if (path.includes('/search/jql')) {
      return json({
        issues: [
          { key: 'FV-1', fields: { assignee: user('r'), reporter: user('c') } },
          { key: 'FV-2', fields: { assignee: user('r'), reporter: null } },
        ],
      });
    }
    if (path.includes('FV-1')) return json({ comments: [] });
    return json({
      comments: [
        comment('c', '2027-02-01T10:00:00.000+0000'),
        comment('c', '2027-03-31T23:00:00.000+0000'),
        comment('c', '2027-04-01T00:00:00.000+0000'),
        comment('c', '2026-12-31T10:00:00.000+0000'),
      ],
    });
  });
  mockRequestConfluence.mockImplementation(async (path: string) => {
    const ids = path.includes('"r"') ? ['1', '2'] : path.includes('"c"') ? ['2', '3'] : [];
    return json({ results: ids.map((id) => ({ content: { id } })) });
  });
  mockRequestTeamworkGraph.mockImplementation(
    async (_query: string, variables: { userId: string }) =>
      json({
        data: {
          atlassianUserGoalsAndProjects: {
            edges: variables.userId.endsWith('/d')
              ? []
              : [{ node: { id: 'goal-1' } }, { node: { __typename: 'AtlassianProject' } }],
            pageInfo: { hasNextPage: false },
          },
        },
      }),
  );
};

describe('teamworkGraphCollaboratorsGateway', () => {
  beforeEach(() => {
    mockRequestJira.mockReset();
    mockRequestConfluence.mockReset();
    mockRequestTeamworkGraph.mockReset();
    givenActivity();
  });

  it('counts the four signals inside the period and omits candidates without any', async () => {
    const signals = await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    expect(signals).toEqual([
      { accountId: 'c', workItemsShared: 1, commentsCrossed: 2, pagesCoedited: 1, goalsShared: 1 },
    ]);
  });

  it('includes the whole last day of the period in the Jira and Confluence queries', async () => {
    await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    const options = mockRequestJira.mock.calls[0]?.[1] as { body: string };
    const search = JSON.parse(options.body) as { jql: string };
    expect(search.jql).toContain('created < "2027-04-01" AND updated >= "2027-01-01"');
    expect(mockRequestConfluence.mock.calls[0]?.[0]).toContain('created < "2027-04-01"');
  });

  it('shares the requests of concurrent reviewees and keeps nothing afterwards', async () => {
    await Promise.all(
      ['r', 'c', 'd'].map((revieweeId) =>
        teamworkGraphCollaboratorsGateway.findCollaborators({ ...input, revieweeId }),
      ),
    );
    expect(mockRequestConfluence).toHaveBeenCalledTimes(3);

    await teamworkGraphCollaboratorsGateway.findCollaborators(input);
    expect(mockRequestConfluence).toHaveBeenCalledTimes(6);
  });

  it('bounds search pages, commented issues and users', async () => {
    const issues = Array.from({ length: 100 }, (_, index) => ({ key: `FV-${index}`, fields: {} }));
    mockRequestJira.mockImplementation(async (path: string) =>
      path.includes('/search/jql')
        ? json({ issues, nextPageToken: 'more' })
        : json({ comments: [] }),
    );
    const candidateIds = Array.from({ length: 60 }, (_, index) => `u${index}`);

    await teamworkGraphCollaboratorsGateway.findCollaborators({ ...input, candidateIds });

    expect(mockRequestJira).toHaveBeenCalledTimes(2 + 40);
    expect(mockRequestConfluence).toHaveBeenCalledTimes(30);
  });

  it('rejects instead of returning zeros when a source fails', async () => {
    mockRequestConfluence.mockResolvedValue({ ok: false, status: 403 });
    await expect(teamworkGraphCollaboratorsGateway.findCollaborators(input)).rejects.toThrow('403');

    givenActivity();
    mockRequestTeamworkGraph.mockResolvedValue(json({ errors: [{ message: 'denied' }] }));
    await expect(teamworkGraphCollaboratorsGateway.findCollaborators(input)).rejects.toThrow(
      'goals',
    );
  });

  it('rejects a failed goals response even when its body looks empty', async () => {
    mockRequestTeamworkGraph.mockResolvedValue({
      ok: false,
      status: 429,
      json: async () => ({ data: { atlassianUserGoalsAndProjects: { edges: [] } } }),
    });

    await expect(teamworkGraphCollaboratorsGateway.findCollaborators(input)).rejects.toThrow('429');
  });

  it('rejects identifiers that could alter the query', async () => {
    await expect(
      teamworkGraphCollaboratorsGateway.findCollaborators({
        ...input,
        candidateIds: ['x") OR ("'],
      }),
    ).rejects.toThrow('Invalid account identifier');
  });
});
