import type { EvidenceSearchQuery } from '../../../evidence/domain/ports';
import { bitbucketEvidenceSource } from '../bitbucketEvidenceSource';
import { confluenceEvidenceSource } from '../confluenceEvidenceSource';
import { evidenceSources } from '../evidenceSources';
import { goalEvidenceSource } from '../goalEvidenceSource';
import { jiraEvidenceSource } from '../jiraEvidenceSource';

const mockGraph = jest.fn();
const mockJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  route: jest.requireActual('@forge/api').route,
  default: {
    asUser: () => ({
      requestTeamworkGraph: mockGraph,
      requestJira: mockJira,
    }),
  },
}));

const SITE = 'https://demo.atlassian.net';
const SUBJECT = 'subject-1';
const USER = { id: `ari:cloud:identity::user/${SUBJECT}` };

const query: EvidenceSearchQuery = {
  subjectAccountId: SUBJECT,
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
  limit: 10,
};

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const failed = (status: number) => ({ ok: false, status, json: async () => ({}) });
const connection = (field: string, nodes: readonly unknown[], next?: string) =>
  ok({
    data: {
      [field]: {
        edges: nodes.map((node) => ({ node })),
        pageInfo: { hasNextPage: Boolean(next), endCursor: next },
      },
    },
  });

const issue = (key: string, createdAt: string, resolvedAt?: string) => ({
  id: key,
  key,
  summary: `Summary ${key}`,
  webUrl: `${SITE}/browse/${key}`,
  createdAt,
  resolvedAt,
});

beforeEach(() => {
  mockGraph.mockReset();
  mockJira.mockReset();
  mockJira.mockImplementation(async (path: { value: string }) =>
    path.value.includes('serverInfo') ? ok({ baseUrl: SITE }) : failed(404),
  );
});

it('exposes the five sources', () => {
  expect(evidenceSources.map((source) => source.type)).toEqual([
    'JIRA',
    'CONFLUENCE',
    'BITBUCKET',
    'GOAL',
    'LOOM',
  ]);
});

describe('jira', () => {
  it('merges assigned and reported, dedupes and keeps both period boundaries', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGraph.mockImplementation(async (graphQuery: string) =>
      graphQuery.includes('ListWorkIssues') || graphQuery.includes('ListIssueComments')
        ? failed(500)
        : graphQuery.includes('Assigned')
          ? connection('atlassianUserAssignedJiraWorkItems', [
              issue('A-1', '2026-07-01T00:00:00Z'),
              issue('A-2', '2026-06-30T23:00:00Z'),
            ])
          : connection('atlassianUserReportedJiraWorkItems', [
              issue('A-1', '2026-07-01T00:00:00Z'),
              issue('A-3', '2026-01-01T00:00:00Z', '2026-12-31T23:59:00Z'),
            ]),
    );

    const items = await jiraEvidenceSource.searchItems(query);

    expect(items.map((item) => item.externalId)).toEqual(['A-3', 'A-1']);
    for (const [graphQuery] of mockGraph.mock.calls) {
      expect(graphQuery).toMatch(/query Fairview_[A-Za-z]+\(/);
    }
    expect(mockJira).not.toHaveBeenCalled();
  });

  it('follows the cursor', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    mockGraph.mockImplementation(async (graphQuery: string, variables: { after?: string }) => {
      if (/ListWorkIssues|ListIssueComments/.test(graphQuery)) return failed(500);
      if (!graphQuery.includes('Assigned')) {
        return connection('atlassianUserReportedJiraWorkItems', []);
      }
      return variables.after
        ? connection('atlassianUserAssignedJiraWorkItems', [issue('A-2', '2026-08-02')])
        : connection('atlassianUserAssignedJiraWorkItems', [issue('A-1', '2026-08-01')], 'c1');
    });

    await expect(jiraEvidenceSource.searchItems(query)).resolves.toHaveLength(2);
  });

  it('throws without leaking the accountId', async () => {
    mockGraph.mockRejectedValue(new Error(`boom ${SUBJECT}`));

    await expect(jiraEvidenceSource.searchItems(query)).rejects.toThrow(
      /^Teamwork Graph request failed$/,
    );
  });

  it('rejects an unexpected accountId before querying', async () => {
    await expect(
      jiraEvidenceSource.searchItems({ ...query, subjectAccountId: 'a" OR 1' }),
    ).rejects.toThrow('Invalid account identifier');
    expect(mockGraph).not.toHaveBeenCalled();
  });

  it('dates a pasted issue link with one REST call', async () => {
    mockJira.mockImplementation(async (path: { value: string }) =>
      path.value.includes('serverInfo')
        ? ok({ baseUrl: SITE })
        : ok({
            key: 'A-1',
            fields: { summary: 'S', created: '2026-08-01', updated: '2026-09-01' },
          }),
    );

    await expect(jiraEvidenceSource.findByUrl(`${SITE}/browse/a-1`, query)).resolves.toEqual({
      kind: 'FOUND',
      candidate: {
        type: 'JIRA',
        externalId: 'A-1',
        title: 'S',
        url: `${SITE}/browse/A-1`,
        activityDates: ['2026-08-01', '2026-09-01'],
      },
    });
  });

  it.each([
    ['https://demo.atlassian.net.evil.com/browse/A-1', 'NOT_RECOGNISED'],
    ['javascript:alert(1)', 'NOT_RECOGNISED'],
    [`${SITE}/wiki/spaces/X/pages/1`, 'NOT_RECOGNISED'],
    [`${SITE}/jira/software/projects/A/boards/1`, 'UNVERIFIABLE'],
    [`${SITE}/browse/A-404`, 'UNVERIFIABLE'],
  ])('classifies %s as %s', async (url, kind) => {
    await expect(jiraEvidenceSource.findByUrl(url, query)).resolves.toEqual({ kind });
  });
});

describe('jira comments', () => {
  const comment = (createdAt: string, author = USER) => ({ createdAt, author });
  const old = (key: string) => issue(key, '2025-01-01');

  const graph =
    (comments: Record<string, readonly unknown[]>) =>
    async (graphQuery: string, variables: { issueId?: string }) => {
      if (graphQuery.includes('ListWorkIssues')) {
        return connection('atlassianUserWorkQuery', [old('C-1'), old('C-1'), old('C-2'), {}]);
      }
      if (graphQuery.includes('ListIssueComments')) {
        const nodes = comments[variables.issueId ?? ''];
        return nodes ? connection('jiraWorkItemComments', nodes) : failed(500);
      }
      return graphQuery.includes('Assigned')
        ? connection('atlassianUserAssignedJiraWorkItems', [issue('A-1', '2026-08-01')])
        : connection('atlassianUserReportedJiraWorkItems', []);
    };

  beforeEach(() => {
    jest.useFakeTimers({ now: Date.parse('2026-11-29') });
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.useRealTimers());

  it('adds issues the subject commented on in the period, reading each once', async () => {
    mockGraph.mockImplementation(
      graph({
        'C-1': [comment('2026-09-01'), comment('2026-01-01')],
        'C-2': [comment('2026-09-02', { id: 'other' })],
        'A-1': [comment('2026-09-03')],
      }),
    );

    const items = await jiraEvidenceSource.searchItems(query);

    expect(items.map((item) => [item.externalId, item.activityDates])).toEqual([
      ['A-1', ['2026-08-01', '2026-09-03']],
      ['C-1', ['2025-01-01', '2026-09-01']],
    ]);
    const reads = mockGraph.mock.calls.filter(([q]) => String(q).includes('ListIssueComments'));
    expect(reads).toHaveLength(3);
    expect(JSON.stringify(items)).not.toContain(SUBJECT);
  });

  it('keeps assigned and reported issues when comments fail', async () => {
    mockGraph.mockImplementation(graph({}));

    const items = await jiraEvidenceSource.searchItems(query);

    expect(items.map((item) => item.externalId)).toEqual(['A-1']);
  });

  it('gives up on slow comments before the source budget', async () => {
    const respond = graph({});
    mockGraph.mockImplementation((graphQuery: string, variables: { issueId?: string }) =>
      /ListWorkIssues|ListIssueComments/.test(graphQuery)
        ? new Promise(() => undefined)
        : respond(graphQuery, variables),
    );

    const pending = jiraEvidenceSource.searchItems(query);
    await jest.advanceTimersByTimeAsync(6_500);

    await expect(pending).resolves.toHaveLength(1);
  });

  it('counts only the comments of the subject when verifying a link', async () => {
    const comments = [
      { created: '2026-09-01', author: { accountId: SUBJECT } },
      { created: '2026-09-02', author: { accountId: 'other' } },
    ];
    mockJira.mockImplementation(async (path: { value: string }) =>
      path.value.includes('serverInfo')
        ? ok({ baseUrl: SITE })
        : ok({ key: 'C-1', fields: { created: '2025-01-01', comment: { comments } } }),
    );

    await expect(jiraEvidenceSource.findByUrl(`${SITE}/browse/C-1`, query)).resolves.toMatchObject({
      candidate: { activityDates: ['2025-01-01', '2026-09-01'] },
    });
  });
});

describe('confluence', () => {
  it('keeps only pages from the work query, once each', async () => {
    const page = {
      id: 'ari:cloud:confluence:c:page/123',
      title: 'Design',
      webUrl: `${SITE}/wiki/spaces/X/pages/123`,
      createdAt: '2026-08-01',
    };
    mockGraph.mockResolvedValue(connection('atlassianUserWorkQuery', [{}, page, page]));

    const items = await confluenceEvidenceSource.searchItems(query);

    expect(items).toHaveLength(1);
    expect(items[0]?.externalId).toBe('123');
  });

  it('verifies a suggested page against the work query, with its graph dates', async () => {
    const page = {
      pageId: '123',
      title: 'Design',
      webUrl: `${SITE}/wiki/spaces/X/pages/123/Design`,
      createdAt: '2026-08-01',
      lastUpdatedAt: '2026-09-01',
    };
    mockGraph.mockResolvedValue(connection('atlassianUserWorkQuery', [page]));

    const lookup = await confluenceEvidenceSource.findByUrl(page.webUrl, query);

    expect(lookup).toMatchObject({
      kind: 'FOUND',
      candidate: { url: page.webUrl, activityDates: ['2026-08-01', '2026-09-01'] },
    });
  });

  it('does not recognise a page missing from the work query, nor other links', async () => {
    const page = { pageId: '123', title: 'Design', webUrl: `${SITE}/wiki/spaces/X/pages/123` };
    mockGraph.mockResolvedValue(connection('atlassianUserWorkQuery', [page]));

    for (const url of [
      `${SITE}/wiki/spaces/X/pages/999`,
      `${SITE}/wiki/spaces/X/overview`,
      'https://other.com/wiki/spaces/X/pages/123',
      `${SITE}/browse/C-1`,
    ]) {
      await expect(confluenceEvidenceSource.findByUrl(url, query)).resolves.toEqual({
        kind: 'NOT_RECOGNISED',
      });
    }
  });
});

describe('bitbucket', () => {
  const base = 'https://bitbucket.org/w/r/pull-requests';
  const pr = (number: number, extra: object) => ({
    title: `PR ${number}`,
    url: `${base}/${number}`,
    createdAt: '2026-08-01',
    provider: { name: 'Bitbucket' },
    ...extra,
  });

  beforeEach(() => {
    mockGraph.mockResolvedValue(
      connection('atlassianUserPullRequests', [
        pr(1, { author: USER }),
        pr(2, { reviewers: [{ user: USER }] }),
        pr(3, { author: { id: 'other' } }),
        pr(4, { author: USER, provider: { name: 'GitHub' }, url: 'https://github.com/x/pull/4' }),
      ]),
    );
  });

  it('keeps the Bitbucket pull requests of the subject, identified by number', async () => {
    const items = await bitbucketEvidenceSource.searchItems(query);

    expect(items.map((item) => item.externalId)).toEqual(['1', '2']);
  });

  it('finds a link only among those items', async () => {
    await expect(bitbucketEvidenceSource.findByUrl(`${base}/1/`, query)).resolves.toMatchObject({
      kind: 'FOUND',
    });
    await expect(bitbucketEvidenceSource.findByUrl(`${base}/3`, query)).resolves.toEqual({
      kind: 'NOT_RECOGNISED',
    });
  });
});

describe('goals', () => {
  const goal = (id: string, owner?: object) => ({
    id,
    name: id,
    url: `https://home.atlassian.com/goal/${id}`,
    createdAt: '2026-01-01',
    owner,
  });

  beforeEach(() => {
    mockGraph.mockImplementation(async (graphQuery: string, variables: { goalId?: string }) => {
      if (graphQuery.includes('ListEvidenceGoals')) {
        return connection('atlassianUserGoalsAndProjects', [
          goal('viewed'),
          goal('owned', USER),
          {},
        ]);
      }
      return connection(
        'atlassianGoalUpdates',
        variables.goalId === 'owned'
          ? [{ createdAt: '2026-10-01', url: 'https://home.atlassian.com/goal/owned/u1' }]
          : [{ createdAt: '2026-10-01', creator: { id: 'other' } }],
      );
    });
  });

  it('returns owned goals linking to the update of the period', async () => {
    await expect(goalEvidenceSource.searchItems(query)).resolves.toEqual([
      {
        type: 'GOAL',
        externalId: 'owned',
        title: 'owned',
        url: 'https://home.atlassian.com/goal/owned/u1',
        activityDates: ['2026-01-01', '2026-10-01'],
      },
    ]);
  });

  it('matches the goal link and ignores goals the subject only viewed', async () => {
    await expect(
      goalEvidenceSource.findByUrl('https://home.atlassian.com/goal/owned', query),
    ).resolves.toMatchObject({ kind: 'FOUND' });
    await expect(
      goalEvidenceSource.findByUrl('https://home.atlassian.com/goal/viewed', query),
    ).resolves.toEqual({ kind: 'NOT_RECOGNISED' });
  });
});
