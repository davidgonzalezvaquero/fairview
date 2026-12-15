import { getAssessment } from '../getAssessment';
import { resumeAtFirstUnanswered } from '../resumeAtFirstUnanswered';
import { answer, assignment, makeDependencies, question } from '../__fixtures__/assessmentFakes';

const input = { actorAccountId: 'acc-me', assignmentId: 'a1' };

describe('resumeAtFirstUnanswered', () => {
  const questions = [question(3), question(1), question(2)];

  it('returns the first unanswered position in question order', () => {
    expect(resumeAtFirstUnanswered(questions, [])).toBe(0);
    expect(resumeAtFirstUnanswered(questions, [answer('r1-q1'), answer('r1-q3')])).toBe(1);
  });

  it('returns the last question when all are answered', () => {
    const answers = [answer('r1-q1'), answer('r1-q2'), answer('r1-q3')];

    expect(resumeAtFirstUnanswered(questions, answers)).toBe(2);
  });
});

describe('getAssessment', () => {
  it('builds a peer form sorted by order without any accountId', async () => {
    const result = await getAssessment(input, makeDependencies({ answers: [answer('r1-q1')] }));

    expect(result).toMatchObject({
      ok: true,
      value: {
        type: 'PEER',
        revieweeName: 'Lucía Gómez',
        anonymousToName: 'Lucía',
        deadline: '2026-12-15',
        resumeIndex: 1,
        questions: [{ id: 'r1-q1' }, { id: 'r1-q2' }],
        answers: [{ questionId: 'r1-q1', rating: 3 }],
      },
    });
    expect(JSON.stringify(result)).not.toContain('acc-');
  });

  it('has no anonymousToName for a self-review', async () => {
    const dependencies = makeDependencies({
      assignments: [assignment({ type: 'SELF', revieweeId: 'acc-me', peerLabel: undefined })],
    });

    const result = await getAssessment(input, dependencies);

    expect(result).toMatchObject({ ok: true, value: { type: 'SELF' } });
    expect(result.ok && result.value.anonymousToName).toBeUndefined();
  });

  it('fails instead of using an accountId when the name is missing', async () => {
    const result = await getAssessment(input, makeDependencies({ names: new Map() }));

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(JSON.stringify(result)).not.toContain('acc-');
  });
});
