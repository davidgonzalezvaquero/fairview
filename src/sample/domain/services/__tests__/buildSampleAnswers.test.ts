import type { RandomSource } from '../../../../assignment/domain/ports';
import type { Assignment, Question } from '../../../../shared/types';
import { SAMPLE_PERIOD_PROFILES } from '../../sampleConstants';
import { buildSampleAnswers } from '../buildSampleAnswers';
import { candidate, cyclingRandom, lcg, sequentialIds } from '../__fixtures__/sampleFakes';

const UPDATED_AT = '2027-03-25T12:00:00.000Z';

const questions: readonly Question[] = [1, 2, 3, 4, 5].map((order) => ({
  id: `q-${order}`,
  reviewId: 'closed',
  order,
  title: `Competency ${order}`,
  competency: `Competency ${order}`,
  scaleMin: 1,
  scaleMax: 5,
}));

const assignment = (
  id: string,
  revieweeId: string,
  type: Assignment['type'],
  status: Assignment['status'] = 'SUBMITTED',
): Assignment => ({
  id,
  reviewId: 'closed',
  revieweeId,
  reviewerId: type === 'SELF' ? revieweeId : 'reviewer',
  type,
  status,
});

describe('buildSampleAnswers', () => {
  const withEvidence = new Map([
    ['rich', [candidate('MC-1'), candidate('MC-2'), candidate('MC-3')]],
  ]);
  const run = (
    assignments: readonly Assignment[],
    evidence = withEvidence,
    options: { readonly periodIndex?: number; readonly random?: RandomSource } = {},
  ) =>
    buildSampleAnswers(assignments, questions, evidence, {
      ids: sequentialIds(),
      random: options.random ?? cyclingRandom(),
      updatedAt: UPDATED_AT,
      periodIndex: options.periodIndex ?? 0,
    });

  const manyAssignments = Array.from({ length: 60 }, (_, index) =>
    assignment(`p-${index}`, 'rich', index % 6 === 0 ? 'SELF' : 'PEER'),
  );

  it.each([0, 1, 2, 3])(
    'attaches at least one evidence to every 1 or 5, and at most 2 to any answer (period %i)',
    (periodIndex) => {
      const { answers, evidence } = run(manyAssignments, withEvidence, { periodIndex });
      const extremes = answers.filter((answer) => answer.rating === 1 || answer.rating === 5);
      expect(extremes.length).toBeGreaterThan(0);
      for (const answer of extremes) {
        expect(
          evidence.filter((item) => item.answerId === answer.id).length,
        ).toBeGreaterThanOrEqual(1);
      }
      for (const answer of answers) {
        expect(evidence.filter((item) => item.answerId === answer.id).length).toBeLessThanOrEqual(
          2,
        );
      }
    },
  );

  it.each([0, 1, 2, 3])(
    'gives a person without evidence in the period only 2 to 4 and no evidence (period %i)',
    (periodIndex) => {
      const { answers, evidence } = run(
        manyAssignments.map((item) => ({ ...item, revieweeId: 'poor' })),
        withEvidence,
        { periodIndex },
      );
      expect(answers.length).toBe(60 * 5);
      expect(answers.every((answer) => [2, 3, 4].includes(answer.rating))).toBe(true);
      expect(evidence).toEqual([]);
    },
  );

  it('a person with evidence in one period and none in another gets 2 to 4 only where there is none', () => {
    const periods = [
      new Map([['alex', [candidate('MC-1')]]]),
      new Map([['alex', [] as ReturnType<typeof candidate>[]]]),
    ];
    const alex = Array.from({ length: 40 }, (_, index) => assignment(`a-${index}`, 'alex', 'PEER'));
    const [recent, old] = periods.map((evidence, periodIndex) =>
      run(alex, evidence, { periodIndex }),
    );
    expect(recent!.answers.some((answer) => answer.rating === 1 || answer.rating === 5)).toBe(true);
    expect(old!.answers.every((answer) => [2, 3, 4].includes(answer.rating))).toBe(true);
    expect(old!.evidence).toEqual([]);
  });

  it.each([0, 7])('gives the share of its profile to the peer answers (profile %i)', (profile) => {
    const peers = Array.from({ length: 30 }, (_, i) => assignment(`p-${i}`, 'rich', 'PEER'));
    const { answers, evidence } = run(peers, withEvidence, {
      periodIndex: profile,
      random: lcg(3),
    });
    const carrying = new Set(evidence.map((item) => item.answerId));
    expect(carrying.size / answers.length).toBeCloseTo(
      SAMPLE_PERIOD_PROFILES[profile]!.evidenceSharePercent / 100,
      1,
    );
  });

  it('writes one answer per submitted assignment and question, none for the others', () => {
    const { answers } = run([
      assignment('done', 'rich', 'PEER'),
      assignment('pending', 'rich', 'PEER', 'NOT_STARTED'),
    ]);
    expect(answers).toHaveLength(5);
    expect(answers.every((answer) => answer.assignmentId === 'done')).toBe(true);
    expect(answers.every((answer) => answer.updatedAt === UPDATED_AT)).toBe(true);
  });

  it('stores real evidence fields and never marks it as suggested by Rovo', () => {
    const { evidence } = run(manyAssignments);
    expect(evidence.length).toBeGreaterThan(0);
    for (const item of evidence) {
      expect(item.type).toBe('JIRA');
      expect(item.suggestedByRovo).toBe(false);
      expect(item.url).toMatch(/^https:\/\//);
      expect(item.title).toContain('Title of');
    }
  });
});
