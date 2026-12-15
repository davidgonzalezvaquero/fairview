import type { Assignment, Question } from '../../../../shared/types';
import type { SamplePeriodPlan, SamplePersonPlan } from '../../sampleStories';
import { buildSampleAnswers } from '../buildSampleAnswers';
import { candidate, lcg, sequentialIds } from '../__fixtures__/sampleFakes';

const questions: readonly Question[] = [1, 2, 3, 4, 5].map((order) => ({
  id: `q-${order}`,
  reviewId: 'closed',
  order,
  title: `Competency ${order}`,
  competency: `Competency ${order}`,
  scaleMin: 1,
  scaleMax: 5,
}));

const peersOf = (revieweeId: string, reviewers: readonly string[]): Assignment[] => [
  {
    id: `self-${revieweeId}`,
    reviewId: 'closed',
    revieweeId,
    reviewerId: revieweeId,
    type: 'SELF',
    status: 'SUBMITTED',
  },
  ...reviewers.map((reviewerId): Assignment => ({
    id: `${revieweeId}-by-${reviewerId}`,
    reviewId: 'closed',
    revieweeId,
    reviewerId,
    type: 'PEER',
    status: 'SUBMITTED',
  })),
];

const plan = (
  accountId: string,
  period: Partial<SamplePeriodPlan>,
  extra: Partial<SamplePersonPlan> = {},
): SamplePersonPlan => ({
  accountId,
  teamId: 't',
  story: 'ORDINARY',
  periods: Array.from({ length: 4 }, () => ({
    present: true,
    peerShift: 0,
    wide: false,
    ...period,
  })),
  ...extra,
});

const run = (
  assignments: readonly Assignment[],
  evidence: ReadonlyMap<string, ReturnType<typeof candidate>[]>,
  plans: readonly SamplePersonPlan[],
  seed: number,
  periodIndex = 0,
) =>
  buildSampleAnswers(assignments, questions, evidence, {
    ids: sequentialIds(),
    random: lcg(seed),
    updatedAt: '2027-03-25T12:00:00.000Z',
    periodIndex,
    plans: new Map(plans.map((p) => [p.accountId, p])),
  });

const withEvidence = new Map([
  ['rich', [candidate('PAY-1'), candidate('PAY-2'), candidate('ABC-3')]],
]);
const SEEDS = Array.from({ length: 40 }, (_, i) => i + 1);

describe('buildSampleAnswers with stories (D-07 point 15)', () => {
  it('a 1 or a 5 always carries evidence, even with the strongest shifts and the disagreeing story', () => {
    const shifts = [-2, -1.4, 0, 1.5];
    for (const peerShift of shifts) {
      for (const wide of [false, true]) {
        for (const seed of SEEDS) {
          const { answers, evidence } = run(
            peersOf('rich', ['r1', 'r2', 'r3']),
            withEvidence,
            [plan('rich', { peerShift, selfShift: peerShift, wide })],
            seed,
          );
          for (const answer of answers.filter((a) => a.rating === 1 || a.rating === 5)) {
            expect(evidence.some((e) => e.answerId === answer.id)).toBe(true);
          }
        }
      }
    }
  });

  it('without evidence nobody gets 1 or 5 and nothing is attached, with any shift or story', () => {
    for (const peerShift of [-2, 1.5]) {
      for (const wide of [false, true]) {
        const { answers, evidence } = run(
          peersOf('poor', ['r1', 'r2', 'r3']),
          new Map(),
          [plan('poor', { peerShift, selfShift: peerShift, wide })],
          3,
        );
        expect(answers.every((a) => a.rating >= 2 && a.rating <= 4)).toBe(true);
        expect(evidence).toEqual([]);
      }
    }
  });

  it('PEERS_DISAGREE: the 3 peer ratings of each question are low, 3 and high', () => {
    for (const seed of SEEDS) {
      const { answers } = run(
        peersOf('rich', ['r1', 'r2', 'r3']),
        withEvidence,
        [plan('rich', { wide: true })],
        seed,
      );
      for (const question of questions) {
        const peer = answers
          .filter((a) => a.questionId === question.id && a.assignmentId.startsWith('rich-by-'))
          .map((a) => a.rating)
          .sort();
        expect(peer[1]).toBe(3);
        expect(peer[0]).toBeLessThanOrEqual(2);
        expect(peer[2]).toBeGreaterThanOrEqual(4);
      }
    }
  });

  it('black box (D-03): the set of peer ratings does not depend on which reviewers they are', () => {
    // Same random sequence, same reviewee, other reviewer accounts: the same ratings per question.
    const ratingsFor = (reviewers: readonly string[]) =>
      run(peersOf('rich', reviewers), withEvidence, [plan('rich', { wide: true })], 11)
        .answers.filter((a) => a.assignmentId.startsWith('rich-by-'))
        .map((a) => [a.questionId, a.rating] as const);
    const first = ratingsFor(['r1', 'r2', 'r3']);
    const second = ratingsFor(['zz', 'yy', 'xx']);
    expect(second).toEqual(first);
  });

  it('a shift moves the peer ratings of the REVIEWED person, not the others', () => {
    const average = (revieweeShifts: Record<string, number>): { a: number; b: number } => {
      const totals: Record<string, number[]> = { a: [], b: [] };
      for (const seed of SEEDS) {
        const { answers } = run(
          [...peersOf('a', ['r1', 'r2', 'r3']), ...peersOf('b', ['r1', 'r2', 'r3'])],
          new Map([
            ['a', [candidate('PAY-1')]],
            ['b', [candidate('PAY-2')]],
          ]),
          [
            plan('a', { peerShift: revieweeShifts.a ?? 0 }),
            plan('b', { peerShift: revieweeShifts.b ?? 0 }),
          ],
          seed,
        );
        for (const answer of answers.filter((x) => x.assignmentId.includes('-by-'))) {
          totals[answer.assignmentId.slice(0, 1)]?.push(answer.rating);
        }
      }
      const mean = (values: number[]) => values.reduce((s, v) => s + v, 0) / values.length;
      return { a: mean(totals.a ?? []), b: mean(totals.b ?? []) } as { a: number; b: number };
    };
    const base = average({});
    const dipped = average({ a: -1.4 });
    expect(dipped.a).toBeLessThan(base.a - 0.5);
    expect(Math.abs(dipped.b - base.b)).toBeLessThan(0.7);
  });

  it('project decline: the cited issue of a declining period is one of the project', () => {
    for (const seed of SEEDS) {
      const { answers, evidence } = run(
        peersOf('rich', ['r1', 'r2', 'r3']),
        withEvidence,
        [
          plan(
            'rich',
            { peerShift: -1.1, theme: 'HANDOVERS' },
            { projectKeyByPeriod: ['ABC', undefined, undefined, undefined] },
          ),
        ],
        seed,
      );
      for (const answer of answers.filter((a) => a.assignmentId.startsWith('rich-by-'))) {
        const attached = evidence.filter((e) => e.answerId === answer.id);
        // The first evidence is the one the comment cites: always the project's.
        expect(attached.length).toBeGreaterThanOrEqual(1);
        expect(attached[0]?.externalId).toBe('ABC-3');
      }
    }
  });

  it('the theme of a period only goes into peer comments, never into the Self one', () => {
    const { answers } = run(
      peersOf('rich', ['r1']),
      withEvidence,
      [plan('rich', { peerShift: -2, selfShift: -2, theme: 'FOLLOW_UP' })],
      5,
    );
    const self = answers.filter((a) => a.assignmentId === 'self-rich');
    expect(self.every((a) => !(a.comment ?? '').includes('Follow-up'))).toBe(true);
    const peer = answers.filter((a) => a.assignmentId.startsWith('rich-by-'));
    expect(peer.some((a) => (a.comment ?? '').includes('Follow-up'))).toBe(true);
  });

  it('comments cite real evidence keys and never name a person', () => {
    const { answers } = run(
      peersOf('rich', ['r1', 'r2', 'r3']),
      withEvidence,
      [plan('rich', { peerShift: -1.4, theme: 'HANDOVERS' })],
      9,
    );
    for (const answer of answers) {
      expect(answer.comment ?? '').not.toMatch(/acc-|Name |\{issue\}|\{competency\}/);
    }
    const cited = answers.filter((a) => /(PAY|ABC)-\d/.test(a.comment ?? ''));
    expect(cited.length).toBeGreaterThan(0);
  });
});
