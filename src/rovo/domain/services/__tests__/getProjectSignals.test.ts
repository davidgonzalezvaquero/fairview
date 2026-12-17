import type { InsightViewer } from '../../../../insight/domain/entities';
import { err, ok } from '../../../../shared/result';
import type {
  ContextSignalKind,
  CrossPeriodInsightsView,
  ProjectHeatmapView,
  ProjectRowView,
  RelativeHeatBand,
  ReviewInsightsView,
} from '../../../../shared/types';
import { getProjectSignals, type ProjectSignalsDependencies } from '../getProjectSignals';

const viewer: InsightViewer = { actorAccountId: 'acc-hr', isHrAdmin: true };

const cell = (band: RelativeHeatBand) => ({ value: 3, delta: -0.6, band });

const row = (
  projectKey: string,
  projectName: string,
  bands: readonly RelativeHeatBand[],
  signal?: ContextSignalKind,
): ProjectRowView => ({
  projectKey,
  projectName,
  peopleCount: 4,
  overall: cell(bands[0] ?? 'SIMILAR_OR_HIGHER'),
  cells: bands.map(cell),
  ...(signal ? { signal: { kind: signal } } : {}),
});

const heatmap = (rows: readonly ProjectRowView[]): ProjectHeatmapView => ({
  columns: [
    { key: 'delivery', competency: 'Delivery', reviewAverage: 3.4 },
    { key: 'ownership', competency: 'Ownership', reviewAverage: 3.2 },
  ],
  reviewAverage: 3.3,
  rows,
});

const crossPeriod = (reviewIds: readonly string[]): CrossPeriodInsightsView => ({
  filters: { selected: { range: 'LAST_3_REVIEWS' }, teams: [] },
  notEnoughReviews: reviewIds.length < 2,
  reviews: reviewIds.map((reviewId) => ({
    reviewId,
    reviewName: reviewId,
    periodFrom: '2026-01-01T00:00:00.000Z',
    periodTo: '2026-03-31T00:00:00.000Z',
    periodLabel: 'Q1 2026',
    periodShortLabel: 'Q1',
  })),
  periodsText: reviewIds.length > 0 ? 'Q3 and Q4 2026' : '',
  includesSampleData: false,
  competencies: [],
  teams: [],
});

const insightsWith = (projects?: ProjectHeatmapView): ReviewInsightsView =>
  ({ projects }) as unknown as ReviewInsightsView;

const makeDeps = (
  heatmaps: Readonly<Record<string, ProjectHeatmapView | undefined>>,
  reviewIds = Object.keys(heatmaps),
  closed: readonly string[] = [],
) => {
  let running = 0;
  let maxRunning = 0;
  const deps = {
    crossPeriod: jest.fn(async () => ok(crossPeriod(reviewIds))),
    insights: jest.fn(async ({ reviewId }: { reviewId: string }) => {
      running += 1;
      maxRunning = Math.max(maxRunning, running);
      await new Promise((resolve) => setTimeout(resolve, 1));
      running -= 1;
      return ok(insightsWith(heatmaps[reviewId]));
    }),
    closedReviews: jest.fn(async () =>
      ok(closed.map((reviewId) => ({ reviewId, reviewName: reviewId }))),
    ),
  } satisfies ProjectSignalsDependencies;
  return { deps, maxRunning: () => maxRunning };
};

describe('getProjectSignals', () => {
  it('flags projects with lower competencies and signal', async () => {
    const atlas = row(
      'ATL',
      'Atlas',
      ['CLEARLY_LOWER', 'SIMILAR_OR_HIGHER'],
      'POSSIBLE_CONTEXT_ISSUE',
    );
    const { deps } = makeDeps({ r1: heatmap([atlas]), r2: heatmap([atlas]) });

    expect(await getProjectSignals(viewer, deps)).toEqual(
      ok({
        periods: 'Q3 and Q4 2026',
        projects: [
          {
            projectName: 'Atlas',
            lowerCompetencies: ['Delivery'],
            latestSignal: 'POSSIBLE_CONTEXT_ISSUE',
            reviewsWithSignal: 2,
            reviewsCompared: 2,
          },
        ],
      }),
    );
  });

  it('lists flagged projects first, then by name', async () => {
    const { deps } = makeDeps({
      r1: heatmap([
        row('ALP', 'Alpha', ['SIMILAR_OR_HIGHER']),
        row('BET', 'Beta', ['SIMILAR_OR_HIGHER']),
        row('ZET', 'Zeta', ['SLIGHTLY_LOWER'], 'LOW_EVIDENCE'),
      ]),
    });

    const result = await getProjectSignals(viewer, deps);

    if (!result.ok) throw new Error('Expected ok');
    expect(result.value.projects.map((p) => p.projectName)).toEqual(['Zeta', 'Alpha', 'Beta']);
  });

  it('groups by project key and keeps the latest name', async () => {
    const { deps } = makeDeps({
      r1: heatmap([row('ATL', 'Atlas old', ['SIMILAR_OR_HIGHER'], 'LOW_EVIDENCE')]),
      r2: heatmap([row('ATL', 'Atlas', ['SIMILAR_OR_HIGHER', 'SLIGHTLY_LOWER'])]),
    });

    const result = await getProjectSignals(viewer, deps);

    expect(result).toEqual(
      ok({
        periods: 'Q3 and Q4 2026',
        projects: [
          {
            projectName: 'Atlas',
            lowerCompetencies: ['Ownership'],
            latestSignal: 'NONE',
            reviewsWithSignal: 1,
            reviewsCompared: 2,
          },
        ],
      }),
    );
  });

  it('uses the visible closed reviews when cross-period has none', async () => {
    const { deps } = makeDeps(
      { only: heatmap([row('ATL', 'Atlas', ['SIMILAR_OR_HIGHER'])]) },
      [],
      ['only'],
    );

    const result = await getProjectSignals(viewer, deps);

    expect(deps.insights).toHaveBeenCalledTimes(1);
    expect(deps.insights).toHaveBeenCalledWith({ reviewId: 'only', viewer });
    expect(result).toMatchObject({ ok: true, value: { periods: '', projects: [{}] } });
  });

  it('skips reviews without project data', async () => {
    const { deps } = makeDeps({ r1: undefined, r2: undefined });

    expect(await getProjectSignals(viewer, deps)).toEqual(
      ok({ periods: 'Q3 and Q4 2026', projects: [] }),
    );
  });

  it('returns no numbers but review counts', async () => {
    const { deps } = makeDeps({
      r1: heatmap([row('ATL', 'Atlas', ['CLEARLY_LOWER'], 'LOW_EVIDENCE')]),
    });

    const result = await getProjectSignals(viewer, deps);

    if (!result.ok) throw new Error('Expected ok');
    expect(JSON.stringify(result.value)).not.toMatch(
      /value"|delta|peopleCount|evidencePercentage|accountId|personKey|ATL"/,
    );
  });

  it('passes FORBIDDEN through', async () => {
    const { deps } = makeDeps({});
    deps.crossPeriod.mockResolvedValue(
      err('FORBIDDEN', 'You do not have access to these insights'),
    );

    expect(await getProjectSignals(viewer, deps)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });

  it('loads reviews one at a time', async () => {
    const atlas = row('ATL', 'Atlas', ['SIMILAR_OR_HIGHER']);
    const { deps, maxRunning } = makeDeps({
      r1: heatmap([atlas]),
      r2: heatmap([atlas]),
      r3: heatmap([atlas]),
    });

    await getProjectSignals(viewer, deps);

    expect(maxRunning()).toBe(1);
  });
});
