import type { Rating } from '../../../../shared/types';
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

const peerRatings = (n: number, peers: readonly [Rating, Rating, Rating]): PersonSeed => ({
  n,
  peers,
});

/** People 1-3 (project ATL) rate `atl`; people 4-9 rate 4. The reference is the whole dataset. */
const scoped = (atl: readonly [Rating, Rating, Rating], overrides: Partial<PersonSeed> = {}) =>
  Array.from({ length: 9 }, (_, i): PersonSeed => {
    const n = i + 1;
    return n <= 3 ? { ...peerRatings(n, atl), ...overrides } : peerRatings(n, [4, 4, 4]);
  });

const heatmap = (
  seeds: readonly PersonSeed[],
  members = [1, 2, 3],
  reference = dataset(...seeds),
) =>
  buildHeatmap({
    data: dataset(...seeds),
    reference,
    questions,
    projects: [project('ATL', members)],
  });

describe('buildHeatmap', () => {
  it('needs 3 people for a row and 3 eligible ones for cells and signal', () => {
    expect(heatmap([{ n: 1 }, { n: 2 }], [1, 2]).rows).toEqual([]);
    const [row] = heatmap([{ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 2 }]).rows;
    expect(row).toMatchObject({ peopleCount: 3, overall: null, cells: [null, null] });
    expect(row?.signal).toBeUndefined();
  });

  it('orders columns by question and projects by name, with the review average', () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3 });
    const view = buildHeatmap({
      data,
      reference: data,
      questions,
      projects: [project('B', [1, 2, 3], 'Zeta'), project('A', [1, 2, 3], 'Alpha')],
    });
    expect(view.columns).toEqual([
      { key: 'delivery', competency: 'Delivery', reviewAverage: 4 },
      { key: 'teamwork', competency: 'Teamwork', reviewAverage: 4 },
    ]);
    expect(view.reviewAverage).toBe(4);
    expect(view.rows.map((row) => row.projectName)).toEqual(['Alpha', 'Zeta']);
  });

  it('names columns after the competency, not the question title', () => {
    const renamed = questions.map((q) =>
      q.id === 'q1' ? { ...q, title: 'Delivers on commitments', competency: ' Delivery  ' } : q,
    );
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3 });
    const view = buildHeatmap({
      data,
      reference: data,
      questions: renamed,
      projects: [project('ATL', [1, 2, 3])],
    });
    expect(view.columns.map((column) => column.competency)).toEqual(['Delivery', 'Teamwork']);
  });

  it('pools the questions of a shared competency in one column and one cell', () => {
    const shared = questions.map((q) => ({
      ...q,
      competency: q.id === 'q1' ? 'Delivery' : 'delivery ',
    }));
    const base = dataset(...[1, 2, 3].map((n): PersonSeed => ({ n, peers: [4, 4, 4] })));
    const data = {
      ...base,
      answers: base.answers.map((answer) =>
        answer.questionId === 'q2' ? { ...answer, rating: 2 as Rating } : answer,
      ),
    };
    const view = buildHeatmap({
      data,
      reference: data,
      questions: shared,
      projects: [project('ATL', [1, 2, 3])],
    });
    expect(view.columns).toHaveLength(1);
    expect(view.columns[0]).toMatchObject({ key: 'delivery', competency: 'Delivery' });
    expect(view.columns[0]?.reviewAverage).toBe(3);
    expect(view.rows[0]?.cells).toHaveLength(1);
    expect(view.rows[0]?.cells[0]?.value).toBe(3);
  });

  it('shows value, delta and band against the review mean', () => {
    const view = heatmap(scoped([2, 2, 2]));
    // Reference (3 * 2 + 6 * 4) / 9 = 3.3; project 2: delta -1.3.
    expect(view.reviewAverage).toBe(3.3);
    expect(view.rows[0]?.overall).toEqual({ value: 2, delta: -1.3, band: 'CLEARLY_LOWER' });
    expect(view.rows[0]?.cells[0]).toEqual({ value: 2, delta: -1.3, band: 'CLEARLY_LOWER' });
  });

  it('bands slightly lower and similar or higher', () => {
    const five = (atl: readonly [Rating, Rating, Rating]): PersonSeed[] => [
      ...[1, 2, 3].map((n) => peerRatings(n, atl)),
      peerRatings(4, [4, 4, 4]),
      peerRatings(5, [4, 4, 4]),
    ];
    // Reference (3 * 3 + 2 * 4) / 5 = 3.4: delta -0.4.
    expect(heatmap(five([3, 3, 3])).rows[0]?.overall).toEqual({
      value: 3,
      delta: -0.4,
      band: 'SLIGHTLY_LOWER',
    });
    expect(heatmap(five([5, 5, 5])).rows[0]?.overall?.band).toBe('SIMILAR_OR_HIGHER');
  });

  it('flags a possible context issue only when the Overall is clearly lower', () => {
    expect(heatmap(scoped([2, 2, 2])).rows[0]?.signal).toEqual({ kind: 'POSSIBLE_CONTEXT_ISSUE' });
    expect(heatmap(scoped([4, 4, 4])).rows[0]?.signal).toEqual({ kind: 'NONE' });
  });

  it('does not flag it when only one competency is clearly lower', () => {
    const seeds = scoped([4, 4, 4]);
    const data = dataset(...seeds);
    // People 1-3: q1 rated 2, q2 rated 5. Overall 3.5 against 3.8: slightly lower only.
    const changed = {
      ...data,
      answers: data.answers.map((answer) => {
        const mine =
          answer.assignmentId.startsWith('asg-1-') ||
          answer.assignmentId.startsWith('asg-2-') ||
          answer.assignmentId.startsWith('asg-3-');
        const rating: Rating = answer.questionId === 'q1' ? 2 : 5;
        return mine && !answer.assignmentId.endsWith('self') ? { ...answer, rating } : answer;
      }),
    };
    const view = buildHeatmap({
      data: changed,
      reference: changed,
      questions,
      projects: [project('ATL', [1, 2, 3])],
    });
    const [row] = view.rows;
    expect(row?.cells[0]?.band).toBe('CLEARLY_LOWER');
    expect(row?.overall).toEqual({ value: 3.5, delta: -0.3, band: 'SLIGHTLY_LOWER' });
    expect(row?.signal).toEqual({ kind: 'NONE' });
  });

  it('reports low evidence only when there is no context issue', () => {
    expect(heatmap(scoped([4, 4, 4], { peerEvidence: false })).rows[0]?.signal).toEqual({
      kind: 'LOW_EVIDENCE',
      evidencePercentage: 0,
    });
    expect(heatmap(scoped([2, 2, 2], { peerEvidence: false })).rows[0]?.signal).toEqual({
      kind: 'POSSIBLE_CONTEXT_ISSUE',
    });
  });

  it('has no figures when the reference has fewer than 3 eligible users', () => {
    const seeds = scoped([2, 2, 2]);
    const reference = dataset({ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 0 });
    const view = heatmap(seeds, [1, 2, 3], reference);
    expect(view.reviewAverage).toBeNull();
    expect(view.columns.map((column) => column.reviewAverage)).toEqual([null, null]);
    expect(view.rows[0]).toMatchObject({ overall: null, cells: [null, null] });
    expect(view.rows[0]?.signal?.kind).not.toBe('POSSIBLE_CONTEXT_ISSUE');
  });

  it('builds the reference from the given scope only, not from people outside it', () => {
    const data = dataset(...[1, 2, 3].map((n) => peerRatings(n, [3, 3, 3])));
    const inScope = dataset(
      ...[1, 2, 3].map((n) => peerRatings(n, [3, 3, 3])),
      ...[4, 5, 6].map((n) => peerRatings(n, [4, 4, 4])),
    );
    const everyone = dataset(
      ...[1, 2, 3].map((n) => peerRatings(n, [3, 3, 3])),
      ...[4, 5, 6].map((n) => peerRatings(n, [4, 4, 4])),
      ...[7, 8, 9].map((n) => peerRatings(n, [5, 5, 5])),
    );
    const projects = [project('ATL', [1, 2, 3])];
    const run = (reference: typeof data) =>
      buildHeatmap({ data, reference, questions, projects }).reviewAverage;
    expect(run(inScope)).toBe(3.5);
    expect(run(everyone)).toBe(4);
  });

  it('contains no account id', () => {
    const view = heatmap(scoped([2, 2, 2]));
    expect(JSON.stringify(view)).not.toContain('acc-');
    expect(findPeerAuthorLeak(view)).toBeUndefined();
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
    // Strict equality: no rating-derived or evidence-derived field may be added (D-03).
    expect(view.groups).toStrictEqual([
      { groupName: 'Atlas', reviewers: 3, reviewsSubmitted: 3, reviewsExpected: 9 },
      { groupName: 'Boreal', reviewers: 3, reviewsSubmitted: 3, reviewsExpected: 12 },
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
