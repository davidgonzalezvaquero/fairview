import type { Rating } from '../../../../shared/types';
import { saveAnswer } from '../saveAnswer';
import { answer, assignment, makeDependencies } from '../__fixtures__/assessmentFakes';

const input = {
  actorAccountId: 'acc-me',
  assignmentId: 'a1',
  questionId: 'r1-q1',
  rating: 4 as Rating,
};

describe('saveAnswer', () => {
  it('saves the first answer and moves the assignment to In progress', async () => {
    const dependencies = makeDependencies();

    const result = await saveAnswer({ ...input, comment: 'Solid work' }, dependencies);

    expect(result).toEqual({
      ok: true,
      value: {
        id: 'new-id',
        assignmentId: 'a1',
        questionId: 'r1-q1',
        rating: 4,
        comment: 'Solid work',
        updatedAt: '2026-11-28T10:00:00.000Z',
        evidence: [],
      },
    });
    expect(dependencies.assignments.updateStatus).toHaveBeenCalledWith('a1', 'IN_PROGRESS');
    expect(JSON.stringify(result)).not.toContain('acc-');
  });

  it('keeps the id of an existing answer and does not repeat the status change', async () => {
    const dependencies = makeDependencies({
      assignments: [assignment({ status: 'IN_PROGRESS' })],
      answers: [answer('r1-q1')],
    });

    const result = await saveAnswer(input, dependencies);

    expect(result).toMatchObject({ ok: true, value: { id: 'ans-r1-q1', rating: 4 } });
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
  });

  it.each([
    ['not a string', 42 as unknown as string],
    ['too long', 'a'.repeat(4001)],
  ])('rejects a comment that is %s without writing', async (_name, comment) => {
    const dependencies = makeDependencies();
    const write = jest.spyOn(dependencies.answers, 'saveAnswer');

    const result = await saveAnswer({ ...input, comment }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(write).not.toHaveBeenCalled();
  });

  it('reports a submission that won the race and leaves the status alone', async () => {
    const dependencies = makeDependencies();
    jest.spyOn(dependencies.answers, 'saveAnswer').mockImplementationOnce(async () => {
      jest
        .spyOn(dependencies.assignments, 'findAssignment')
        .mockResolvedValue(assignment({ status: 'SUBMITTED' }));
      return null;
    });

    const result = await saveAnswer(input, dependencies);

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'This assessment has already been submitted',
      },
    });
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
    expect(dependencies.evidence.replaceForAnswer).not.toHaveBeenCalled();
  });

  it('treats a blank comment as absent', async () => {
    const result = await saveAnswer({ ...input, comment: '   ' }, makeDependencies());

    expect(result.ok && result.value.comment).toBeUndefined();
  });

  it.each([0, 6, 2.5, Number.NaN])('rejects rating %p', async (rating) => {
    const dependencies = makeDependencies();

    const result = await saveAnswer({ ...input, rating: rating as Rating }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(dependencies.answers.saveAnswer).not.toHaveBeenCalled();
  });

  it('rejects a question from another review', async () => {
    const dependencies = makeDependencies();

    const result = await saveAnswer({ ...input, questionId: 'r2-q1' }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(dependencies.answers.saveAnswer).not.toHaveBeenCalled();
  });
});
