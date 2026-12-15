import type { InsightContext } from '../loadInsightContext';
import { selectInsightPeople } from '../selectInsightPeople';

const context = {
  review: { periodFrom: '2026-10-01', periodTo: '2026-12-31' },
  participants: [{ reviewId: 'r1', accountId: 'u1', teamId: 't1' }],
  data: { participants: [], assignments: [], answers: [] },
} as unknown as InsightContext;

const dependencies = {
  teams: { listTeamNames: async () => new Map([['t1', 'Delivery']]) },
  projects: {
    listProjects: async () => {
      throw new Error('Jira search failed with status 500');
    },
  },
};

describe('selectInsightPeople without project data', () => {
  beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => jest.restoreAllMocks());

  it('keeps people and teams and omits projects', async () => {
    const result = await selectInsightPeople({ actorAccountId: 'hr' }, context, dependencies);

    expect(result).toMatchObject({ ok: true, value: { personIds: ['u1'] } });
    if (!result.ok) return;
    expect(result.value.projects).toBeUndefined();
    expect(result.value.filters.projects).toBeUndefined();
  });

  it('fails instead of ignoring a requested project filter', async () => {
    const result = await selectInsightPeople(
      { actorAccountId: 'hr', projectKey: 'ATL' },
      context,
      dependencies,
    );

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
  });
});
