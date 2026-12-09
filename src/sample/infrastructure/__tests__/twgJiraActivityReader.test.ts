import { twgJiraActivityReader } from '../twgJiraActivityReader';

const mockGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  route: jest.requireActual('@forge/api').route,
  default: { asUser: () => ({ requestTeamworkGraph: mockGraph }) },
}));

const SITE = 'https://demo.atlassian.net';
const SUBJECT = 'subject-1';
const USER = { id: `ari:cloud:identity::user/${SUBJECT}` };
const OTHER = { id: 'ari:cloud:identity::user/someone-else' };
const FROM = '2026-04-03';
const TO = '2027-04-01';

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });
const page = (field: string, nodes: readonly unknown[], next?: string) =>
  ok({
    data: {
      [field]: {
        edges: nodes.map((node) => ({ node })),
        pageInfo: { hasNextPage: Boolean(next), endCursor: next },
      },
    },
  });
const issue = (key: string, createdAt: string, resolvedAt?: string) => ({
  id: `id-${key}`,
  key,
  summary: `Summary ${key}`,
  webUrl: `${SITE}/browse/${key}`,
  createdAt,
  resolvedAt,
});

type Handlers = Partial<Record<string, (variables: Record<string, unknown>) => unknown>>;

/** Answers each query by the field it asks for. */
const graph = (handlers: Handlers) =>
  mockGraph.mockImplementation(async (query: string, variables: Record<string, unknown>) => {
    const field = Object.keys(handlers).find((name) => query.includes(`${name}(`));
    if (!field) return page('none', []);
    return handlers[field]!(variables);
  });

const read = (deadlineMs = 5_000) =>
  twgJiraActivityReader.readActivity({ subjectAccountId: SUBJECT, from: FROM, to: TO, deadlineMs });

beforeEach(() => {
  mockGraph.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('twgJiraActivityReader', () => {
  it('reads the three lists and keeps every date of each issue, deduplicated by issue', async () => {
    graph({
      atlassianUserAssignedJiraWorkItems: () =>
        page('atlassianUserAssignedJiraWorkItems', [
          issue('AA-1', '2026-05-01T00:00:00Z', '2026-06-01T00:00:00Z'),
        ]),
      atlassianUserReportedJiraWorkItems: () =>
        page('atlassianUserReportedJiraWorkItems', [
          issue('AA-1', '2026-05-01T00:00:00Z', '2026-06-01T00:00:00Z'),
          issue('BB-2', '2026-11-20T00:00:00Z'),
        ]),
      atlassianUserWorkQuery: () =>
        page('atlassianUserWorkQuery', [
          issue('AA-1', '2026-05-01T00:00:00Z', '2026-06-01T00:00:00Z'),
        ]),
      jiraWorkItemComments: () => page('jiraWorkItemComments', []),
    });
    const result = await read();
    expect(result.map((c) => c.externalId).sort()).toEqual(['AA-1', 'BB-2']);
    const aa = result.find((c) => c.externalId === 'AA-1')!;
    expect(aa).toMatchObject({ type: 'JIRA', url: `${SITE}/browse/AA-1`, title: 'Summary AA-1' });
    expect(aa.activityDates).toEqual(['2026-05-01T00:00:00Z', '2026-06-01T00:00:00Z']);
  });

  it('paginates to the end, beyond the 10 pages and the cap of 100 of suggest-evidence', async () => {
    const pages = 12;
    graph({
      atlassianUserAssignedJiraWorkItems: (variables) => {
        const n = variables.after ? Number(variables.after) : 0;
        const nodes = Array.from({ length: 25 }, (_, i) =>
          issue(`AS-${n * 25 + i}`, '2026-08-01T00:00:00Z'),
        );
        return page(
          'atlassianUserAssignedJiraWorkItems',
          nodes,
          n + 1 < pages ? String(n + 1) : undefined,
        );
      },
    });
    const result = await read();
    expect(result).toHaveLength(pages * 25);
  });

  it('asks for one comment call per issue, not per period, and keeps only the dates of the subject', async () => {
    const comments = jest.fn(() =>
      page('jiraWorkItemComments', [
        { createdAt: '2026-10-10T00:00:00Z', author: USER },
        { createdAt: '2026-10-11T00:00:00Z', author: OTHER },
        { createdAt: '2025-01-01T00:00:00Z', author: USER },
      ]),
    );
    graph({
      atlassianUserWorkQuery: () =>
        page('atlassianUserWorkQuery', [
          issue('ONLY-1', '2025-01-01T00:00:00Z'),
          issue('ONLY-2', '2025-01-01T00:00:00Z'),
        ]),
      jiraWorkItemComments: comments,
    });
    const result = await read();
    expect(comments).toHaveBeenCalledTimes(2);
    // Issues created long before the span come in through the subject's own comment.
    expect(result.map((c) => c.externalId).sort()).toEqual(['ONLY-1', 'ONLY-2']);
    expect(result[0]?.activityDates).toContain('2026-10-10T00:00:00Z');
    expect(result[0]?.activityDates).not.toContain('2026-10-11T00:00:00Z');
    // Only in the work feed: the creation date was someone else's, and the comment of 2025 is
    // outside the span, so only the subject's comment of the span is kept.
    expect(result[0]?.activityDates).toEqual(['2026-10-10T00:00:00Z']);
    expect(
      mockGraph.mock.calls.every(([query]) => !/comment[^s]*text|body/i.test(String(query))),
    ).toBe(true);
  });

  it('reads comments of at most 40 issues, those only in the work query first', async () => {
    const owned = Array.from({ length: 30 }, (_, i) => issue(`OWN-${i}`, '2026-08-01T00:00:00Z'));
    const worked = Array.from({ length: 30 }, (_, i) => issue(`WRK-${i}`, '2025-01-01T00:00:00Z'));
    const asked: string[] = [];
    graph({
      atlassianUserAssignedJiraWorkItems: () => page('atlassianUserAssignedJiraWorkItems', owned),
      atlassianUserWorkQuery: () => page('atlassianUserWorkQuery', [...owned, ...worked]),
      jiraWorkItemComments: (variables) => {
        asked.push(String(variables.issueId));
        return page('jiraWorkItemComments', []);
      },
    });
    await read();
    expect(asked).toHaveLength(40);
    expect(asked.filter((id) => id.startsWith('id-WRK-'))).toHaveLength(30);
  });

  it('drops an issue only in the work feed when the subject did not comment on it', async () => {
    graph({
      atlassianUserAssignedJiraWorkItems: () =>
        page('atlassianUserAssignedJiraWorkItems', [issue('MINE-1', '2026-09-01T00:00:00Z')]),
      atlassianUserWorkQuery: () =>
        page('atlassianUserWorkQuery', [
          issue('MINE-1', '2026-09-01T00:00:00Z'),
          issue('WATCHED-1', '2026-09-01T00:00:00Z', '2026-10-01T00:00:00Z'),
        ]),
      jiraWorkItemComments: () =>
        page('jiraWorkItemComments', [{ createdAt: '2026-09-15T00:00:00Z', author: OTHER }]),
    });
    expect((await read()).map((c) => c.externalId)).toEqual(['MINE-1']);
  });

  it('returns only Jira work items with activity inside the span', async () => {
    graph({
      atlassianUserAssignedJiraWorkItems: () =>
        page('atlassianUserAssignedJiraWorkItems', [
          issue('IN-1', '2026-09-01T00:00:00Z'),
          issue('OUT-1', '2020-01-01T00:00:00Z'),
          { id: 'page-1', webUrl: `${SITE}/wiki/page`, createdAt: '2026-09-01T00:00:00Z' },
        ]),
    });
    expect((await read()).map((c) => c.externalId)).toEqual(['IN-1']);
  });

  it('keeps what it read when one list fails and rejects only when none could be read', async () => {
    graph({
      atlassianUserAssignedJiraWorkItems: () =>
        page('atlassianUserAssignedJiraWorkItems', [issue('OK-1', '2026-09-01T00:00:00Z')]),
      atlassianUserReportedJiraWorkItems: () => ({
        ok: false,
        status: 500,
        json: async () => ({}),
      }),
    });
    expect((await read()).map((c) => c.externalId)).toEqual(['OK-1']);

    mockGraph.mockReset();
    mockGraph.mockImplementation(async () => ({ ok: false, status: 500, json: async () => ({}) }));
    await expect(read()).rejects.toThrow('Teamwork Graph activity could not be read');
  });

  it('returns what it has at the deadline', async () => {
    jest.useFakeTimers();
    try {
      graph({
        atlassianUserAssignedJiraWorkItems: () =>
          page('atlassianUserAssignedJiraWorkItems', [issue('FAST-1', '2026-09-01T00:00:00Z')]),
        atlassianUserReportedJiraWorkItems: () => new Promise(() => undefined),
        atlassianUserWorkQuery: () => new Promise(() => undefined),
      });
      const pending = read(3_000);
      await jest.advanceTimersByTimeAsync(3_100);
      expect((await pending).map((c) => c.externalId)).toEqual(['FAST-1']);
    } finally {
      jest.useRealTimers();
    }
  });

  it('logs no account id when something fails', async () => {
    graph({
      atlassianUserAssignedJiraWorkItems: () =>
        page('atlassianUserAssignedJiraWorkItems', [issue('OK-1', '2026-09-01T00:00:00Z')]),
      atlassianUserReportedJiraWorkItems: () => {
        throw new Error(`failed for ${SUBJECT}`);
      },
    });
    await read();
    expect(JSON.stringify((console.error as jest.Mock).mock.calls)).not.toContain(SUBJECT);
  });
});
