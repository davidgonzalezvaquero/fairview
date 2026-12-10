import { createTeamworkGraphCollaboratorsGateway } from '../collaboratorsGateway';

const teamworkGraphCollaboratorsGateway = createTeamworkGraphCollaboratorsGateway();

const mockRequestJira = jest.fn();
const mockRequestTeamworkGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: {
    asUser: () => ({
      requestJira: mockRequestJira,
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
const connection = (field: string, nodes: readonly unknown[], hasNextPage = false) =>
  json({
    data: {
      [field]: {
        edges: nodes.map((node) => ({ node })),
        pageInfo: { hasNextPage, endCursor: hasNextPage ? 'next' : null },
      },
    },
  });
const item = (id: string, createdAt = '2027-01-10T10:00:00Z', resolvedAt?: string) => ({
  id,
  createdAt,
  resolvedAt,
});
const comment = (author: string, createdAt: string) => ({
  createdAt,
  author: { id: `ari:cloud:identity::user/${author}` },
});

interface Variables {
  readonly userId?: string;
  readonly issueId?: string;
  readonly since?: string;
}

interface Jira {
  readonly assigned: Record<string, readonly unknown[]>;
  readonly reported: Record<string, readonly unknown[]>;
  readonly comments: Record<string, readonly unknown[]>;
}

const defaultJira: Jira = {
  assigned: { r: [item('FV-1'), item('FV-2')] },
  // FV-1 repeats in both lists of `r` and must count once.
  reported: { r: [item('FV-1')], c: [item('FV-1')] },
  comments: {
    'FV-2': [
      comment('c', '2027-02-01T10:00:00.000Z'),
      comment('c', '2027-03-31T23:00:00.000Z'),
      comment('c', '2027-04-01T00:00:00.000Z'),
      comment('c', '2026-12-31T10:00:00.000Z'),
      comment('outsider', '2027-02-01T10:00:00.000Z'),
    ],
  },
};

const page = (pageId: string, createdAt = '2027-01-10T10:00:00Z', lastUpdatedAt = createdAt) => ({
  pageId,
  createdAt,
  lastUpdatedAt,
});
const defaultPages: Record<string, readonly unknown[]> = {
  // Issues of the same query do not match the page fragment and arrive empty.
  r: [page('1'), page('2'), {}],
  c: [
    page('2'),
    page('3'),
    page('1', '2026-05-01T00:00:00Z', '2026-12-31T23:00:00Z'),
    page('4', '2027-04-01T00:00:00Z'),
  ],
};

const givenTeamworkGraph = (jira: Jira = defaultJira, pages = defaultPages): void => {
  mockRequestTeamworkGraph.mockImplementation(async (query: string, variables: Variables) => {
    const userId = variables.userId?.split('/')[1] ?? '';
    if (query.includes('atlassianUserWorkQuery')) {
      return connection('atlassianUserWorkQuery', pages[userId] ?? []);
    }
    if (query.includes('atlassianUserAssignedJiraWorkItems')) {
      return connection('atlassianUserAssignedJiraWorkItems', jira.assigned[userId] ?? []);
    }
    if (query.includes('atlassianUserReportedJiraWorkItems')) {
      return connection('atlassianUserReportedJiraWorkItems', jira.reported[userId] ?? []);
    }
    if (query.includes('jiraWorkItemComments')) {
      return connection('jiraWorkItemComments', jira.comments[variables.issueId ?? ''] ?? []);
    }
    return connection(
      'atlassianUserGoalsAndProjects',
      userId === 'd' ? [] : [{ id: 'goal-1' }, { __typename: 'AtlassianProject' }],
    );
  });
};

const callsTo = (text: string) =>
  mockRequestTeamworkGraph.mock.calls.filter(([query]) => String(query).includes(text));

const input = {
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  revieweeId: 'r',
  candidateIds: ['r', 'c', 'd'],
};

const givenActivity = (): void => {
  givenTeamworkGraph();
};

describe('teamworkGraphCollaboratorsGateway', () => {
  beforeEach(() => {
    // `since` is relative to today, so today is fixed after the period.
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2027-04-10T00:00:00Z'));
    mockRequestJira.mockReset();
    mockRequestTeamworkGraph.mockReset();
    givenActivity();
  });

  afterEach(() => jest.restoreAllMocks());

  it('counts the four signals inside the period and omits candidates without any', async () => {
    const signals = await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    expect(signals).toEqual([
      { accountId: 'c', workItemsShared: 1, commentsCrossed: 2, pagesCoedited: 1, goalsShared: 1 },
    ]);
  });

  it('reads work items, comments and pages only from Teamwork Graph, as named operations', async () => {
    await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    expect(mockRequestJira).not.toHaveBeenCalled();
    for (const [query] of mockRequestTeamworkGraph.mock.calls) {
      expect(query).toMatch(/query Fairview_[A-Za-z]+\(/);
    }
    expect(callsTo('jiraWorkItemComments').map(([, variables]) => variables)).toEqual([
      expect.objectContaining({ issueId: 'FV-1', since: 'P100D' }),
      expect.objectContaining({ issueId: 'FV-2' }),
    ]);
    expect(callsTo('atlassianUserWorkQuery')).toHaveLength(3);
  });

  it('counts a shared item by its dates or a comment of the two users in the period', async () => {
    const old = '2026-06-01T10:00:00Z';
    const items = [
      item('resolved', old, '2027-03-31T23:00:00Z'),
      item('commented', old),
      item('commented-by-third', old),
      item('stale', old, '2026-07-01T10:00:00Z'),
      item('later', '2027-04-01T00:00:00Z'),
    ];
    givenTeamworkGraph({
      assigned: { r: items },
      reported: { c: items },
      comments: {
        commented: [comment('r', '2027-01-01T00:00:00Z')],
        'commented-by-third': [comment('d', '2027-02-01T00:00:00Z')],
      },
    });

    const signals = await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    expect(signals.find((signal) => signal.accountId === 'c')).toMatchObject({
      workItemsShared: 2,
      commentsCrossed: 1,
    });
    expect(callsTo('jiraWorkItemComments').map(([, v]) => v.issueId)).not.toContain('later');
  });

  it('asks for no comments when the period has not started', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-11-30T00:00:00Z'));

    await teamworkGraphCollaboratorsGateway.findCollaborators(input);

    expect(callsTo('jiraWorkItemComments')).toHaveLength(0);
  });

  it('shares the requests of concurrent reviewees and keeps nothing afterwards', async () => {
    await Promise.all(
      ['r', 'c', 'd'].map((revieweeId) =>
        teamworkGraphCollaboratorsGateway.findCollaborators({ ...input, revieweeId }),
      ),
    );
    expect(callsTo('atlassianUserWorkQuery')).toHaveLength(3);
    mockRequestTeamworkGraph.mockClear();

    await teamworkGraphCollaboratorsGateway.findCollaborators(input);
    expect(callsTo('atlassianUserWorkQuery')).toHaveLength(3);
  });

  it('bounds work item pages, commented items and users', async () => {
    const items = Array.from({ length: 25 }, (_, index) => item(`FV-${index}`));
    mockRequestTeamworkGraph.mockImplementation(async (query: string, variables: Variables) => {
      const field = /\{\s*(\w+)\(/.exec(query)?.[1] ?? '';
      if (field === 'jiraWorkItemComments') return connection(field, [], true);
      if (field === 'atlassianUserGoalsAndProjects') return connection(field, []);
      if (field === 'atlassianUserWorkQuery') return connection(field, [], true);
      const own = items.map((node) => ({ ...node, id: `${variables.userId}-${node.id}` }));
      return connection(field, own, true);
    });
    const candidateIds = Array.from({ length: 60 }, (_, index) => `u${index}`);

    await teamworkGraphCollaboratorsGateway.findCollaborators({ ...input, candidateIds });

    expect(callsTo('JiraWorkItems(')).toHaveLength(30 * 2 * 2);
    expect(callsTo('jiraWorkItemComments')).toHaveLength(40 * 4);
    expect(callsTo('atlassianUserWorkQuery')).toHaveLength(30 * 4);
  });

  it('rejects instead of returning zeros when a source fails', async () => {
    for (const field of [
      'atlassianUserAssignedJiraWorkItems',
      'atlassianUserReportedJiraWorkItems',
      'jiraWorkItemComments',
      'atlassianUserGoalsAndProjects',
      'atlassianUserWorkQuery',
    ]) {
      givenActivity();
      const succeed = mockRequestTeamworkGraph.getMockImplementation();
      mockRequestTeamworkGraph.mockImplementation(async (query: string, variables: Variables) =>
        query.includes(field)
          ? json({ errors: [{ message: 'denied' }] })
          : succeed?.(query, variables),
      );
      await expect(teamworkGraphCollaboratorsGateway.findCollaborators(input)).rejects.toThrow();
    }
  });

  it('rejects a failed goals response even when its body looks empty', async () => {
    const succeed = mockRequestTeamworkGraph.getMockImplementation();
    mockRequestTeamworkGraph.mockImplementation(async (query: string, variables: Variables) =>
      query.includes('atlassianUserGoalsAndProjects')
        ? {
            ok: false,
            status: 429,
            json: async () => ({ data: { atlassianUserGoalsAndProjects: { edges: [] } } }),
          }
        : succeed?.(query, variables),
    );

    await expect(teamworkGraphCollaboratorsGateway.findCollaborators(input)).rejects.toMatchObject({
      code: 'TWG_atlassianUserGoalsAndProjects_HTTP_429',
    });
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
