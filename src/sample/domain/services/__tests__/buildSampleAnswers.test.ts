import type { Assignment, Question } from '../../../../shared/types';
import { buildSampleAnswers } from '../buildSampleAnswers';
import { NOW, candidate, cyclingRandom, sequentialIds } from '../__fixtures__/sampleFakes';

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
  const withEvidence = new Map([['rich', [candidate('MC-1'), candidate('MC-2'), candidate('MC-3')]]]);
  const run = (assignments: readonly Assignment[], evidence = withEvidence) =>
    buildSampleAnswers(assignments, questions, evidence, {
      ids: sequentialIds(),
      random: cyclingRandom(),
      now: NOW,
    });

  const manyAssignments = Array.from({ length: 60 }, (_, index) =>
    assignment(`p-${index}`, 'rich', index % 6 === 0 ? 'SELF' : 'PEER'),
  );

  it('attaches at least one evidence to every 1 or 5, and at most 2 to any answer', () => {
    const { answers, evidence } = run(manyAssignments);
    const extremes = answers.filter((answer) => answer.rating === 1 || answer.rating === 5);
    expect(extremes.length).toBeGreaterThan(0);
    for (const answer of extremes) {
      expect(evidence.filter((item) => item.answerId === answer.id).length).toBeGreaterThanOrEqual(1);
    }
    for (const answer of answers) {
      expect(evidence.filter((item) => item.answerId === answer.id).length).toBeLessThanOrEqual(2);
    }
  });

  it('gives a person without evidence only 2 to 4 and no evidence', () => {
    const { answers, evidence } = run(
      manyAssignments.map((item) => ({ ...item, revieweeId: 'poor' })),
    );
    expect(answers.length).toBe(60 * 5);
    expect(answers.every((answer) => [2, 3, 4].includes(answer.rating))).toBe(true);
    expect(evidence).toEqual([]);
  });

  it('writes one answer per submitted assignment and question, none for the others', () => {
    const { answers } = run([
      assignment('done', 'rich', 'PEER'),
      assignment('pending', 'rich', 'PEER', 'NOT_STARTED'),
    ]);
    expect(answers).toHaveLength(5);
    expect(answers.every((answer) => answer.assignmentId === 'done')).toBe(true);
    expect(answers.every((answer) => answer.updatedAt === NOW)).toBe(true);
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
