import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import {
  dataset,
  project,
  questions,
  teamNames,
  type PersonSeed,
} from '../__fixtures__/insightFakes';
import { buildCalibration } from '../buildCalibration';
import { buildHeatmap, buildThemes } from '../buildThemesAndHeatmap';

const heatmap = (seeds: readonly PersonSeed[], members = seeds.map((seed) => seed.n)) =>
  buildHeatmap({ data: dataset(...seeds), questions, projects: [project('ATL', members)] });

const low = (n: number, peerEvidence = true): PersonSeed => ({
  n,
  peers: [2, 2, 2],
  peerEvidence,
});

describe('buildHeatmap', () => {
  it('needs 3 people for a row and 3 eligible ones for cells and signal', () => {
    expect(heatmap([{ n: 1 }, { n: 2 }]).rows).toEqual([]);
    const [row] = heatmap([{ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 2 }]).rows;
    expect(row).toMatchObject({ peopleCount: 3, overall: null, cells: [null, null] });
    expect(row?.signal).toBeUndefined();
  });

  it('orders competencies by question and projects by name', () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3 });
    const view = buildHeatmap({
      data,
      questions,
      projects: [project('B', [1, 2, 3], 'Zeta'), project('A', [1, 2, 3], 'Alpha')],
    });
    expect(view.competencies).toEqual(['Delivery', 'Teamwork']);
    expect(view.rows.map((row) => row.projectName)).toEqual(['Alpha', 'Zeta']);
  });

  it.each([
    [[3, 3, 2], 2.7, 'LOW'],
    [[3, 3, 3], 3, 'FAIR'],
    [[3, 4, 4], 3.7, 'GOOD'],
    [[4, 4, 4], 4, 'HIGH'],
  ] as const)('bands peer ratings %p as %p %s', (peers, value, band) => {
    const [first, second, third] = peers;
    const seeds = [1, 2, 3].map((n): PersonSeed => ({ n, peers: [first, second, third] }));
    expect(heatmap(seeds).rows[0]?.overall).toEqual({ value, band });
  });

  it('puts the context issue before low evidence', () => {
    expect(heatmap([low(1, false), low(2, false), { n: 3 }]).rows[0]?.signal).toEqual({
      kind: 'POSSIBLE_CONTEXT_ISSUE',
    });
    expect(
      heatmap([low(1, false), { n: 2, peerEvidence: false }, { n: 3 }]).rows[0]?.signal,
    ).toEqual({ kind: 'LOW_EVIDENCE', evidencePercentage: 33 });
    // Exactly half below 3 is not more than half.
    expect(heatmap([low(1), low(2), { n: 3 }, { n: 4 }]).rows[0]?.signal).toEqual({
      kind: 'NONE',
    });
  });
});

describe('buildThemes', () => {
  const refs = new Map(
    [
      ['c1', 'acc-1', 't1'],
      ['c2', 'acc-2', 't1'],
      ['c3', 'acc-3', 't2'],
      ['c4', 'acc-1', 't1'],
    ].map(([ref, revieweeId, teamId]) => [
      ref ?? '',
      { revieweeId: revieweeId ?? '', teamId: teamId ?? '' },
    ]),
  );
  const draft = { title: 'Estimates', tone: 'CONCERN' as const };
  const run = (found: readonly string[], projects = [project('X', [9], 'Atlas')]) =>
    buildThemes({ drafts: [{ ...draft, refs: found }], refs, teamNames, projects });

  it('needs comments about 3 people and ignores unknown refs', () => {
    expect(run(['c1', 'c2', 'c4', 'c9'])).toEqual([]);
  });

  it('scopes by team count or mostly project', () => {
    expect(run(['c1', 'c2', 'c3', 'c4'])).toEqual([
      { ...draft, mentions: 4, scope: { kind: 'TEAMS', count: 2 } },
    ]);
    expect(run(['c1', 'c2', 'c3'], [project('X', [1, 2], 'Atlas')])[0]?.scope).toEqual({
      kind: 'MOSTLY_PROJECT',
      name: 'Atlas',
    });
  });

  it('drops mostly when projects tie for the most mentions', () => {
    const tied = [project('Z', [1, 2], 'Zeta'), project('A', [1, 2], 'Atlas')];
    expect(run(['c1', 'c2', 'c3'], tied)[0]?.scope).toEqual({ kind: 'TEAMS', count: 2 });
  });
});

describe('buildCalibration', () => {
  /** People 1-3 are reviewed by `reviewers`; team of each reviewer given by `teams`. */
  const calibrate = (
    reviewers: readonly (readonly [number, number, number])[],
    teams: Readonly<Record<number, string>> = {},
  ) => {
    const seeds: PersonSeed[] = Array.from({ length: 9 }, (_, i) => {
      const n = i + 1;
      const assigned = reviewers[i];
      return {
        n,
        teamId: teams[n] ?? 't1',
        reviewers: assigned,
        submittedPeers: assigned ? 3 : 0,
        peers: n === 1 ? [5, 5, 5] : [3, 3, 3],
      };
    });
    return buildCalibration({ data: dataset(...seeds), teamNames });
  };
  const twoTeams = { 4: 't1', 5: 't1', 6: 't1', 7: 't2', 8: 't2', 9: 't2' };

  it('groups by the reviewers team without names or ids', () => {
    const view = calibrate(
      [
        [4, 5, 6],
        [7, 8, 9],
      ],
      twoTeams,
    );
    expect(view.groups).toEqual([
      expect.objectContaining({
        groupName: 'Atlas',
        reviewers: 3,
        averageGiven: 5,
        vsOtherReviewers: 2,
        evidencePercentage: 100,
      }),
      expect.objectContaining({ groupName: 'Boreal', averageGiven: 3, vsOtherReviewers: -2 }),
    ]);
    expect(findPeerAuthorLeak(view)).toBeUndefined();
    expect(JSON.stringify(view)).not.toContain('acc-');
  });

  it('is empty when a group has fewer than 3 reviewers', () => {
    expect(calibrate([[4, 5, 7]], twoTeams).groups).toEqual([]);
  });

  it('is empty when the reviewers left out are 1 or 2', () => {
    const view = calibrate(
      [
        [4, 5, 6],
        [7, 4, 5],
      ],
      { 7: 'hidden-team' },
    );
    expect(view.groups).toEqual([]);
  });

  it('ignores answers about people who are not eligible', () => {
    const data = dataset({ n: 1, submittedPeers: 2 }, { n: 2, reviewers: [5, 6, 7] });
    expect(buildCalibration({ data, teamNames }).groups).toEqual([]);
  });
});
