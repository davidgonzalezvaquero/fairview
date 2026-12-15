import { buildActivityJql, jiraActivityReader } from '../jiraActivityReader';

const mockJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  route: jest.requireActual('@forge/api').route,
  default: { asUser: () => ({ requestJira: mockJira }) },
}));

const SITE = 'https://demo.atlassian.net';
const FROM = '2026-03-01T00:00:00.000Z';
const TO = '2026-12-31T23:59:59.000Z';
const ALICE = 'acc-alice';
const BOB = 'acc-bob';

/** A Forge `Route` keeps its text in `value`. */
const text = (path: unknown): string => (path as { value: string }).value;

const ok = (body: unknown) => ({ ok: true, status: 200, json: async () => body });

interface Issue {
  key: string;
  summary?: string;
  created?: string;
  resolved?: string | null;
  assignee?: string;
  reporter?: string;
  comments?: readonly { by: string; at: string; body?: string }[];
}
const toIssue = (i: Issue) => ({
  key: i.key,
  fields: {
    summary: i.summary ?? `Summary ${i.key}`,
    created: i.created ?? '2025-01-01T10:00:00.000+0000',
    resolutiondate: i.resolved ?? null,
    assignee: i.assignee ? { accountId: i.assignee } : null,
    reporter: i.reporter ? { accountId: i.reporter } : null,
    comment: {
      comments: (i.comments ?? []).map((c) => ({
        created: c.at,
        author: { accountId: c.by },
        body: c.body ?? 'secret text',
      })),
    },
  },
});
const searchPage = (issues: readonly Issue[], nextPageToken?: string) =>
  ok({ issues: issues.map(toIssue), ...(nextPageToken ? { nextPageToken } : { isLast: true }) });

/** Route by path: serverInfo answers the site, search answers with `onSearch`. */
const jira = (onSearch: (body: Record<string, unknown>) => unknown) =>
  mockJira.mockImplementation(async (path: unknown, init?: { body?: string }) => {
    if (text(path).includes('/serverInfo')) return ok({ baseUrl: SITE });
    return onSearch(JSON.parse(init?.body ?? '{}') as Record<string, unknown>);
  });
const searches = () => mockJira.mock.calls.filter(([path]) => text(path).includes('/search/jql'));

const read = (ids: readonly string[], deadlineMs = 5_000) =>
  jiraActivityReader.readActivity({ subjectAccountIds: ids, from: FROM, to: TO, deadlineMs });

beforeEach(() => {
  mockJira.mockReset();
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('buildActivityJql', () => {
  it('quotes and escapes account ids and starts one day before the span', () => {
    const jql = buildActivityJql(['a"b', 'c'], '2026-03-01T00:00:00.000Z');
    expect(jql).toBe(
      '(assignee in ("a\\"b","c") OR reporter in ("a\\"b","c")) AND updated >= "2026-02-28" ORDER BY updated DESC',
    );
  });
});

describe('jiraActivityReader', () => {
  it('searches once for all people with the documented payload', async () => {
    jira(() => searchPage([]));
    await read([ALICE, BOB, ALICE]);
    expect(searches()).toHaveLength(1);
    const [path, init] = searches()[0] as [unknown, { method: string; body: string }];
    expect(text(path)).toBe('/rest/api/3/search/jql');
    expect(init.method).toBe('POST');
    const body = JSON.parse(init.body) as { jql: string; fields: string[]; maxResults: number };
    expect(body.jql).toContain(`assignee in ("${ALICE}","${BOB}")`);
    expect(body.jql).toContain('ORDER BY updated DESC');
    expect(body.fields).toEqual(
      expect.arrayContaining([
        'summary',
        'created',
        'resolutiondate',
        'assignee',
        'reporter',
        'comment',
      ]),
    );
    expect(body.maxResults).toBe(100);
  });

  it('attributes created and resolved to assignee and reporter, comments to their author', async () => {
    jira(() =>
      searchPage([
        {
          key: 'ITS-1',
          created: '2026-03-10T09:00:00.000+0000',
          resolved: '2026-04-01T09:00:00.000+0000',
          assignee: ALICE,
          reporter: BOB,
          comments: [{ by: ALICE, at: '2026-03-12T09:00:00.000+0000' }],
        },
        {
          key: 'ITS-2',
          created: '2026-05-01T09:00:00.000+0000',
          reporter: BOB,
          comments: [
            { by: ALICE, at: '2026-05-02T09:00:00.000+0000' },
            { by: 'stranger', at: '2026-05-03T09:00:00.000+0000' },
          ],
        },
      ]),
    );
    const result = await read([ALICE, BOB]);
    const alice = result.get(ALICE) ?? [];
    const bob = result.get(BOB) ?? [];
    expect(alice.map((c) => [c.externalId, [...c.activityDates].sort()])).toEqual([
      [
        'ITS-1',
        [
          '2026-03-10T09:00:00.000+0000',
          '2026-03-12T09:00:00.000+0000',
          '2026-04-01T09:00:00.000+0000',
        ],
      ],
      // Only commented on ITS-2: just the comment date.
      ['ITS-2', ['2026-05-02T09:00:00.000+0000']],
    ]);
    expect(bob.map((c) => [c.externalId, c.activityDates])).toEqual([
      ['ITS-1', ['2026-03-10T09:00:00.000+0000', '2026-04-01T09:00:00.000+0000']],
      ['ITS-2', ['2026-05-01T09:00:00.000+0000']],
    ]);
    expect(alice[0]).toMatchObject({
      type: 'JIRA',
      title: 'Summary ITS-1',
      url: `${SITE}/browse/ITS-1`,
    });
  });

  it('keeps only dates inside the span and drops issues with none', async () => {
    jira(() =>
      searchPage([
        {
          key: 'OLD-1',
          created: '2025-01-01T09:00:00.000+0000',
          resolved: '2026-06-01T09:00:00.000+0000',
          assignee: ALICE,
        },
        { key: 'OLD-2', created: '2025-01-01T09:00:00.000+0000', assignee: ALICE },
        { key: 'NEW-1', created: '2027-02-01T09:00:00.000+0000', assignee: ALICE },
      ]),
    );
    const alice = (await read([ALICE])).get(ALICE) ?? [];
    expect(alice.map((c) => [c.externalId, c.activityDates])).toEqual([
      ['OLD-1', ['2026-06-01T09:00:00.000+0000']],
    ]);
  });

  it('falls back to the key as title and returns an entry for every requested person', async () => {
    jira(() =>
      searchPage([
        { key: 'ITS-3', summary: '', created: '2026-04-01T09:00:00.000+0000', assignee: ALICE },
      ]),
    );
    const result = await read([ALICE, BOB]);
    expect(result.get(ALICE)?.[0]?.title).toBe('ITS-3');
    expect(result.get(BOB)).toEqual([]);
  });

  it('splits people into several searches and runs them with a bounded number in flight', async () => {
    const ids = Array.from({ length: 60 }, (_, i) => `acc-${i}`);
    let inFlight = 0;
    let maxInFlight = 0;
    jira(async () => {
      inFlight += 1;
      maxInFlight = Math.max(maxInFlight, inFlight);
      await new Promise((resolve) => setTimeout(resolve, 5));
      inFlight -= 1;
      return searchPage([]);
    });
    await read(ids);
    expect(searches()).toHaveLength(3);
    const first = JSON.parse((searches()[0]?.[1] as { body: string }).body) as { jql: string };
    expect(first.jql.match(/acc-/g)).toHaveLength(50);
    expect(maxInFlight).toBeLessThanOrEqual(4);
  });

  it('follows nextPageToken and stops at the total cap', async () => {
    let page = 0;
    const tokens: unknown[] = [];
    jira((body) => {
      tokens.push(body['nextPageToken']);
      page += 1;
      return searchPage(
        Array.from({ length: 100 }, (_, i) => ({
          key: `P${page}-${i}`,
          created: '2026-04-01T09:00:00.000+0000',
          assignee: `other-${page}-${i}`,
        })),
        `token-${page}`,
      );
    });
    await read([ALICE]);
    // 600 issues in all: six pages of 100, then it stops although more are announced.
    expect(searches()).toHaveLength(6);
    expect(tokens).toEqual([undefined, 'token-1', 'token-2', 'token-3', 'token-4', 'token-5']);
  });

  it('keeps at most 60 issues per person and stops paging when everybody is full', async () => {
    let page = 0;
    jira(() => {
      page += 1;
      return searchPage(
        Array.from({ length: 100 }, (_, i) => ({
          key: `P${page}-${i}`,
          created: '2026-04-01T09:00:00.000+0000',
          assignee: ALICE,
        })),
        `token-${page}`,
      );
    });
    const alice = (await read([ALICE])).get(ALICE) ?? [];
    expect(alice).toHaveLength(60);
    expect(searches()).toHaveLength(1);
  });

  it('one very active person does not starve the others', async () => {
    jira(() =>
      searchPage([
        ...Array.from({ length: 100 }, (_, i) => ({
          key: `A-${i}`,
          created: '2026-04-01T09:00:00.000+0000',
          assignee: ALICE,
        })),
        { key: 'B-1', created: '2026-04-02T09:00:00.000+0000', assignee: BOB },
      ]),
    );
    const result = await read([ALICE, BOB]);
    expect(result.get(ALICE)).toHaveLength(60);
    expect(result.get(BOB)).toHaveLength(1);
  });

  it('returns what it has read when the deadline passes', async () => {
    let calls = 0;
    mockJira.mockImplementation(async (path: unknown) => {
      if (text(path).includes('/serverInfo')) return ok({ baseUrl: SITE });
      calls += 1;
      if (calls === 1) {
        return searchPage(
          [{ key: 'ITS-9', created: '2026-04-01T09:00:00.000+0000', assignee: ALICE }],
          'next',
        );
      }
      return new Promise(() => undefined);
    });
    const result = await read([ALICE], 50);
    expect(result.get(ALICE)?.map((c) => c.externalId)).toEqual(['ITS-9']);
  });

  it('rejects only when no page could be read, with no ids in the message or the logs', async () => {
    jira(() => ({ ok: false, status: 503, json: async () => ({ errorMessages: [ALICE] }) }));
    const failure = await read([ALICE]).catch((e: Error) => e);
    expect((failure as Error).message).toBe('Jira activity could not be read');
    const logged = JSON.stringify((console.error as jest.Mock).mock.calls);
    expect(logged).not.toContain(ALICE);
    expect(logged).toContain('sample jira search failed');
  });

  it('keeps the pages read when a later page fails and logs without ids or keys', async () => {
    let calls = 0;
    jira(() => {
      calls += 1;
      return calls === 1
        ? searchPage(
            [{ key: 'ITS-5', created: '2026-04-01T09:00:00.000+0000', assignee: ALICE }],
            'next',
          )
        : { ok: false, status: 500, json: async () => ({}) };
    });
    const alice = (await read([ALICE])).get(ALICE) ?? [];
    expect(alice.map((c) => c.externalId)).toEqual(['ITS-5']);
    const logged = JSON.stringify((console.error as jest.Mock).mock.calls);
    expect(logged).not.toContain(ALICE);
    expect(logged).not.toContain('ITS-5');
  });

  it('never keeps comment bodies', async () => {
    jira(() =>
      searchPage([
        {
          key: 'ITS-7',
          assignee: ALICE,
          comments: [{ by: ALICE, at: '2026-04-02T09:00:00.000+0000', body: 'private words' }],
        },
      ]),
    );
    const result = await read([ALICE]);
    expect(JSON.stringify([...result])).not.toContain('private words');
  });
});
