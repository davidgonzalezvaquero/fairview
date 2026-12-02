import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import { err } from '../../../../shared/result';
import type { InsightViewer } from '../../entities';
import { makeCrossDependencies, peopleOf, type PeriodSeed } from '../__fixtures__/crossPeriodFakes';
import { hr, manager, namesFor } from '../__fixtures__/insightFakes';
import { classifyThemeTrends } from '../classifyThemeTrends';
import { getCrossPeriodThemes } from '../getCrossPeriodThemes';

const period = (id: string, periodTo: string, numbers: readonly number[]): PeriodSeed => ({
  id,
  periodTo,
  people: peopleOf(numbers),
});

const older = period('r1', '2025-06-30', [1, 2, 3]);
const newer = period('r2', '2026-06-30', [4, 5, 6]);

const run = (deps: ReturnType<typeof makeCrossDependencies>, viewer: InsightViewer = hr) =>
  getCrossPeriodThemes({ viewer, range: 'LAST_3_REVIEWS' }, deps);

const range = (from: number, count: number) => Array.from({ length: count }, (_, i) => from + i);

describe('classifyThemeTrends', () => {
  /** `previous` and `latest` comments of one theme, out of 20 sent per review. */
  const classify = (previous: number, latest: number) => {
    type Entry = [string, { reviewId: string; revieweeId: string }];
    const entries = [
      ...range(1, previous).map((n): Entry => [`p${n}`, { reviewId: 'old', revieweeId: `a${n}` }]),
      ...range(1, latest).map((n): Entry => [`l${n}`, { reviewId: 'new', revieweeId: `a${n}` }]),
    ];
    return classifyThemeTrends({
      drafts: [{ title: 'Estimates', tone: 'CONCERN', refs: entries.map(([ref]) => ref) }],
      refs: new Map(entries),
      previousId: 'old',
      latestId: 'new',
      sent: new Map([
        ['old', 20],
        ['new', 20],
      ]),
    });
  };

  // 2 of 20 comments = 10 points.
  it.each([
    [3, 5, 'UP'],
    [3, 4, 'STABLE'],
    [5, 3, 'DOWN'],
    [4, 3, 'STABLE'],
    [0, 3, 'UP'],
    [3, 0, 'DOWN'],
  ] as const)('goes from %i to %i comments as %s', (previous, latest, trend) => {
    expect(classify(previous, latest)).toEqual([{ title: 'Estimates', tone: 'CONCERN', trend }]);
  });

  it('drops a theme about 2 people in each review, even if the union has more', () => {
    const refs = new Map([
      ['c1', { reviewId: 'old', revieweeId: 'a' }],
      ['c2', { reviewId: 'old', revieweeId: 'b' }],
      ['c3', { reviewId: 'new', revieweeId: 'c' }],
      ['c4', { reviewId: 'new', revieweeId: 'd' }],
    ]);
    const themes = classifyThemeTrends({
      drafts: [{ title: 'Estimates', tone: 'CONCERN', refs: [...refs.keys(), 'c9'] }],
      refs,
      previousId: 'old',
      latestId: 'new',
      sent: new Map([
        ['old', 2],
        ['new', 2],
      ]),
    });
    expect(themes).toEqual([]);
  });

  it('sorts by latest weight and title', () => {
    const refs = new Map(
      range(1, 4).map((n) => [`c${n}`, { reviewId: 'new', revieweeId: `a${n}` }]),
    );
    const draft = (title: string, count: number) => ({
      title,
      tone: 'STRENGTH' as const,
      refs: range(1, count).map((n) => `c${n}`),
    });
    const themes = classifyThemeTrends({
      drafts: [draft('Zeta', 3), draft('Beta', 4), draft('Alpha', 3)],
      refs,
      previousId: 'old',
      latestId: 'new',
      sent: new Map([['new', 4]]),
    });
    expect(themes.map((theme) => theme.title)).toEqual(['Beta', 'Alpha', 'Zeta']);
  });
});

describe('getCrossPeriodThemes', () => {
  it('is hidden without two reviews or with comments about 2 people in one', async () => {
    const one = makeCrossDependencies([older]);
    const few = makeCrossDependencies([period('r1', '2025-06-30', [1, 2]), newer]);
    for (const deps of [one, few]) {
      await expect(run(deps)).resolves.toEqual({ ok: true, value: { hidden: true, themes: [] } });
      expect(deps.detect).not.toHaveBeenCalled();
    }
  });

  it('sends only the two latest reviews, alternating opaque refs', async () => {
    const deps = makeCrossDependencies([period('r0', '2024-06-30', [7, 8, 9]), older, newer]);
    await run(deps);
    expect(deps.data.loadReviewData.mock.calls.map(([id]) => id)).toEqual(['r1', 'r2']);
    expect(deps.detect).toHaveBeenCalledTimes(1);
    const first = deps.detect.mock.calls[0]?.[0].comments.slice(0, 4);
    expect(first?.map((c) => c.ref)).toEqual(['c1', 'c2', 'c3', 'c4']);
    // Odd refs come from the older review (people 1-3), even ones from the latest (4-6).
    expect(first?.map((c) => c.text)).toEqual([
      'Peer comment 1 q1',
      'Peer comment 4 q1',
      'Peer comment 2 q1',
      'Peer comment 5 q1',
    ]);
    const texts = deps.detect.mock.calls[0]?.[0].comments.map((c) => c.text) ?? [];
    expect(texts.some((text) => text.startsWith('Self'))).toBe(false);
  });

  it('gives each review 100 comments, shared by turns between reviewees', async () => {
    const deps = makeCrossDependencies([
      period('r1', '2025-06-30', range(1, 40)),
      period('r2', '2026-06-30', range(101, 40)),
    ]);
    await run(deps);
    const texts = deps.detect.mock.calls[0]?.[0].comments.map((c) => c.text) ?? [];
    expect(texts).toHaveLength(200);
    const perPerson = new Map<string, number>();
    for (const text of texts) {
      const person = text.split(' ')[2] ?? '';
      perPerson.set(person, (perPerson.get(person) ?? 0) + 1);
    }
    expect(perPerson.size).toBe(80);
    // 40 people and 100 comments per review: 2 or 3 each.
    expect(new Set(perPerson.values())).toEqual(new Set([2, 3]));
  });

  it('redacts the names of every participant of both reviews', async () => {
    const deps = makeCrossDependencies([older, newer], { names: namesFor(6) });
    await run(deps);
    expect(deps.detect.mock.calls[0]?.[0].redactedNames).toEqual([...namesFor(6).values()]);
  });

  it('does not call the LLM when a participant name is missing', async () => {
    const deps = makeCrossDependencies([older, newer], { names: namesFor(5) });
    await expect(run(deps)).resolves.toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
    expect(deps.detect).not.toHaveBeenCalled();
  });

  it('fails when Rovo fails', async () => {
    const deps = makeCrossDependencies([older, newer]);
    deps.detect.mockResolvedValueOnce(err('INTERNAL_ERROR', 'Rovo unavailable'));
    await expect(run(deps)).resolves.toMatchObject({ error: { code: 'INTERNAL_ERROR' } });
  });

  it('returns only title, tone and trend', async () => {
    const deps = makeCrossDependencies([older, newer], {
      drafts: [{ title: 'Estimates', tone: 'CONCERN', refs: ['c1', 'c3', 'c5'] }],
    });
    const result = await run(deps);
    expect(result).toEqual({
      ok: true,
      value: { hidden: false, themes: [{ title: 'Estimates', tone: 'CONCERN', trend: 'DOWN' }] },
    });
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toMatch(/acc-|Person \d|revieweeId|reviewId/);
  });

  it('stores the comparison and never calls the LLM again for the same people', async () => {
    const deps = makeCrossDependencies([older, newer], {
      drafts: [{ title: 'Estimates', tone: 'CONCERN', refs: ['c1', 'c3', 'c5'] }],
    });
    const first = await run(deps);
    expect(await run(deps)).toEqual(first);
    expect(deps.detect).toHaveBeenCalledTimes(1);
    expect(deps.themes.saveThemes).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(deps.themes.saveThemes.mock.calls[0]?.[1])).not.toMatch(/acc-|Person/);
  });

  it('is FORBIDDEN to a viewer who manages nobody', async () => {
    const deps = makeCrossDependencies([older, newer]);
    await expect(run(deps, manager)).resolves.toMatchObject({ error: { code: 'FORBIDDEN' } });
    expect(deps.detect).not.toHaveBeenCalled();
  });
});
