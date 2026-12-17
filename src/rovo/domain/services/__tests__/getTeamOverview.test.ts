import type { InsightViewer } from '../../../../insight/domain/entities';
import { err, ok } from '../../../../shared/result';
import type {
  CompetencyPairView,
  CrossPeriodInsightsView,
  CrossPeriodThemesView,
  ReviewInsightsView,
} from '../../../../shared/types';
import { getTeamOverview, type TeamOverviewDependencies } from '../getTeamOverview';

const viewer: InsightViewer = { actorAccountId: 'acc-boss', isHrAdmin: false };

const teamsOf = (ids: readonly string[]) =>
  ids.map((id) => ({ id, name: id === 't1' ? 'Atlas' : 'Borealis' }));

const crossPeriod = (
  teamIds: readonly string[],
  cellValues: readonly (number | null)[],
  teamId?: string,
): CrossPeriodInsightsView => ({
  filters: { selected: { range: 'LAST_3_REVIEWS', teamId }, teams: teamsOf(teamIds) },
  notEnoughReviews: false,
  reviews: cellValues.map((_value, index) => ({
    reviewId: `r${index + 1}`,
    reviewName: `Review ${index + 1}`,
    periodFrom: '2026-01-01T00:00:00.000Z',
    periodTo: '2026-03-31T00:00:00.000Z',
    periodLabel: 'Q1 2026',
    periodShortLabel: 'Q1',
  })),
  periodsText: 'Q3 and Q4 2026',
  includesSampleData: false,
  competencies: [],
  teams: teamId
    ? [
        {
          teamId,
          teamName: 'Atlas',
          cells: cellValues.map((value) =>
            value === null ? null : { value, delta: 0, band: 'SIMILAR_OR_HIGHER' as const },
          ),
        },
      ]
    : [],
});

const pair = (competency: string, peersAverage: number | null): CompetencyPairView => ({
  key: competency.toLowerCase(),
  competency,
  selfAverage: 3,
  peersAverage,
});

const insightsWith = (competencies: readonly CompetencyPairView[]): ReviewInsightsView =>
  ({ competencies }) as unknown as ReviewInsightsView;

const themes: CrossPeriodThemesView = {
  hidden: false,
  themes: [{ title: 'Estimates', tone: 'CONCERN', trend: 'UP' }],
};

const makeDeps = (
  teamIds: readonly string[] = ['t1'],
  cellValues: readonly (number | null)[] = [3.0, 3.4],
) =>
  ({
    crossPeriod: jest.fn(async ({ teamId }: { teamId?: string }) =>
      ok(crossPeriod(teamIds, cellValues, teamId)),
    ),
    insights: jest.fn(async ({ teamId }: { teamId?: string }) =>
      ok(
        insightsWith(
          teamId
            ? [pair('Delivery', 3.6), pair('Execution', 3.0), pair('Ownership', 2.8)]
            : [pair('Delivery', 3.2), pair('Execution', 3.1), pair('Ownership', 3.2)],
        ),
      ),
    ),
    themes: jest.fn(async () => ok(themes)),
    now: () => Date.now(),
    budgetMs: 50,
  }) satisfies TeamOverviewDependencies;

describe('getTeamOverview', () => {
  it('describes the only team without asking', async () => {
    const deps = makeDeps();

    expect(await getTeamOverview(viewer, undefined, deps)).toEqual(
      ok({
        teamName: 'Atlas',
        periods: 'Q3 and Q4 2026',
        competencies: [
          { competency: 'Delivery', level: 'HIGHER' },
          { competency: 'Execution', level: 'SIMILAR' },
          { competency: 'Ownership', level: 'LOWER' },
        ],
        trend: 'RISING',
        themes: [{ title: 'Estimates', tone: 'CONCERN', trend: 'UP' }],
      }),
    );
    expect(deps.insights).toHaveBeenCalledWith({ reviewId: 'r2', teamId: 't1', viewer });
    expect(deps.insights).toHaveBeenCalledWith({ reviewId: 'r2', viewer });
  });

  it('lists teams when there is more than one', async () => {
    const deps = makeDeps(['t2', 't1']);

    expect(await getTeamOverview(viewer, undefined, deps)).toEqual(
      ok({
        choices: [
          { teamId: 't1', teamName: 'Atlas' },
          { teamId: 't2', teamName: 'Borealis' },
        ],
      }),
    );
    expect(deps.insights).not.toHaveBeenCalled();
  });

  it('describes the chosen team', async () => {
    const deps = makeDeps(['t1', 't2']);

    expect(await getTeamOverview(viewer, 't1', deps)).toMatchObject({
      ok: true,
      value: { teamName: 'Atlas' },
    });
  });

  it('ignores an unknown team', async () => {
    const deps = makeDeps(['t1', 't2']);

    expect(await getTeamOverview(viewer, 'invented', deps)).toMatchObject({
      ok: true,
      value: { choices: [{ teamId: 't1' }, { teamId: 't2' }] },
    });
  });

  it('ignores an unknown team even when there is only one', async () => {
    const deps = makeDeps(['t1']);

    expect(await getTeamOverview(viewer, 'invented', deps)).toEqual(
      ok({ choices: [{ teamId: 't1', teamName: 'Atlas' }] }),
    );
  });

  it('skips themes when the time budget is spent', async () => {
    const deps = makeDeps();
    let calls = 0;
    const late = { ...deps, now: () => (calls++ === 0 ? 0 : 60_000), budgetMs: 45_000 };

    expect(await getTeamOverview(viewer, undefined, late)).toMatchObject({
      ok: true,
      value: { teamName: 'Atlas', themes: [] },
    });
    expect(deps.themes).not.toHaveBeenCalled();
  });

  it('answers without themes when they fail', async () => {
    const failing = makeDeps();
    failing.themes.mockRejectedValue(new Error('LLM down'));
    const slow = makeDeps();
    slow.themes.mockImplementation(
      () => new Promise((resolve) => setTimeout(() => resolve(ok(themes)), 200)),
    );
    const hidden = makeDeps();
    hidden.themes.mockResolvedValue(ok({ hidden: true, themes: [] }));
    jest.spyOn(console, 'error').mockImplementation(() => undefined);

    for (const deps of [failing, slow, hidden]) {
      expect(await getTeamOverview(viewer, undefined, deps)).toMatchObject({
        ok: true,
        value: { teamName: 'Atlas', themes: [] },
      });
    }
  });

  it('returns no numbers', async () => {
    const result = await getTeamOverview(viewer, undefined, makeDeps());

    if (!result.ok) throw new Error('Expected ok');
    expect(JSON.stringify(result.value)).not.toMatch(
      /value"|delta|peersAverage|selfAverage|accountId|personKey|\d\.\d/,
    );
  });

  it('trend is null with one review', async () => {
    const result = await getTeamOverview(viewer, undefined, makeDeps(['t1'], [3.2]));

    expect(result).toMatchObject({ ok: true, value: { trend: null } });
  });

  it('passes FORBIDDEN through', async () => {
    const deps = makeDeps();
    deps.crossPeriod.mockResolvedValue(
      err('FORBIDDEN', 'You do not have access to these insights'),
    );

    expect(await getTeamOverview(viewer, undefined, deps)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });
});
