import { submitAssignment } from '../submitAssignment';
import { answer, makeDependencies } from '../__fixtures__/assessmentFakes';

const input = { actorAccountId: 'acc-me', assignmentId: 'a1' };

describe('submitAssignment', () => {
  it('requires every question to be answered', async () => {
    const dependencies = makeDependencies({ answers: [answer('r1-q1')] });

    const result = await submitAssignment(input, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
  });

  it('submits and returns no accountId', async () => {
    const dependencies = makeDependencies({ answers: [answer('r1-q1'), answer('r1-q2')] });

    const result = await submitAssignment(input, dependencies);

    expect(result).toEqual({ ok: true, value: { assignmentId: 'a1', status: 'SUBMITTED' } });
    expect(dependencies.assignments.updateStatus).toHaveBeenCalledWith('a1', 'SUBMITTED');
  });
});
