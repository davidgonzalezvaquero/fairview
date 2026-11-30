import { forgeSummaryJobQueue } from '../forgeSummaryJobQueue';
import { createProjectMembershipReader } from '../jiraProjectMembershipReader';
import { sha256PersonKeyProvider } from '../sha256PersonKeyProvider';
import { teamworkGraphTeamNameReader } from '../teamworkGraphTeamNameReader';

const mockPush = jest.fn();
const mockQueueParams = jest.fn();

jest.mock('@forge/events', () => ({
  Queue: class {
    push = mockPush;
    constructor(params: unknown) {
      mockQueueParams(params);
    }
  },
}));
jest.mock('@forge/api', () => ({ __esModule: true, default: {}, route: jest.fn() }));
jest.mock('../../../participant/infrastructure/teamworkGraphTeamDirectory', () => ({
  teamworkGraphTeamDirectory: {
    listTeamsForUser: async () => [{ id: 'team-1', name: 'Atlas' }],
  },
}));

describe('sha256PersonKeyProvider', () => {
  it('gives a stable 32 hex key per review and person', () => {
    const key = sha256PersonKeyProvider.keyFor('r1', 'person');

    expect(key).toMatch(/^[0-9a-f]{32}$/);
    expect(sha256PersonKeyProvider.keyFor('r1', 'person')).toBe(key);
    expect(sha256PersonKeyProvider.keyFor('r2', 'person')).not.toBe(key);
  });
});

describe('teamworkGraphTeamNameReader', () => {
  it('maps visible teams to their names', async () => {
    await expect(teamworkGraphTeamNameReader.listTeamNames('actor')).resolves.toEqual(
      new Map([['team-1', 'Atlas']]),
    );
  });
});

describe('forgeSummaryJobQueue', () => {
  it('pushes batches of 50 events carrying only reviewId and personKey', async () => {
    const jobs = Array.from({ length: 51 }, (_, index) => ({
      reviewId: 'r1',
      personKey: `key-${index}`,
      accountId: 'must-not-travel',
    }));

    await forgeSummaryJobQueue.enqueue(jobs);

    expect(mockQueueParams).toHaveBeenCalledWith({ key: 'fairview-summaries' });
    expect(mockPush.mock.calls.map(([events]) => events.length)).toEqual([50, 1]);
    expect(mockPush.mock.calls[1]?.[0]).toEqual([
      {
        body: { reviewId: 'r1', personKey: 'key-50' },
        concurrency: { key: 'fairview-summaries', limit: 2 },
      },
    ]);
  });

  it('pushes nothing without jobs', async () => {
    await forgeSummaryJobQueue.enqueue([]);

    expect(mockPush).not.toHaveBeenCalled();
  });
});

const page = (body: unknown): object => ({ ok: true, status: 200, json: async () => body });

const issue = (key: string, name: string, assignee: string, reporter?: string): object => ({
  fields: {
    project: { key, name },
    assignee: { accountId: assignee },
    reporter: reporter ? { accountId: reporter } : null,
  },
});

const query = {
  periodFrom: '2026-01-01',
  periodTo: '2026-06-30',
  participantIds: ['p1', 'p2'],
};

describe('project membership reader', () => {
  it('groups participants by project across pages, sorted by name', async () => {
    const request = jest
      .fn()
      .mockResolvedValueOnce(
        page({ issues: [issue('ZED', 'Zeta', 'p1', 'outsider')], nextPageToken: 'next' }),
      )
      .mockResolvedValueOnce(
        page({ issues: [issue('ZED', 'Zeta', 'p2', 'p1'), issue('ATL', 'Atlas', 'p2')] }),
      );

    await expect(createProjectMembershipReader(request).listProjects(query)).resolves.toEqual([
      { projectKey: 'ATL', projectName: 'Atlas', memberAccountIds: ['p2'] },
      { projectKey: 'ZED', projectName: 'Zeta', memberAccountIds: ['p1', 'p2'] },
    ]);

    const first = JSON.parse(String(request.mock.calls[0]?.[0]));
    expect(first.jql).toContain('updated >= "2026-01-01" AND updated < "2026-07-01"');
    expect(JSON.parse(String(request.mock.calls[1]?.[0])).nextPageToken).toBe('next');
  });

  it('does not search without participants', async () => {
    const request = jest.fn();

    await expect(
      createProjectMembershipReader(request).listProjects({ ...query, participantIds: [] }),
    ).resolves.toEqual([]);
    expect(request).not.toHaveBeenCalled();
  });

  it('rejects on a failed search without naming anyone', async () => {
    const request = jest.fn().mockResolvedValue({ ok: false, status: 403, json: async () => ({}) });

    await expect(createProjectMembershipReader(request).listProjects(query)).rejects.toThrow(
      /^Jira search failed with status 403$/,
    );
  });
});
