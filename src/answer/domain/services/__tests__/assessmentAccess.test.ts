import { getAssessment } from '../getAssessment';
import { saveAnswer } from '../saveAnswer';
import { submitAssignment } from '../submitAssignment';
import { assignment, makeDependencies, review } from '../__fixtures__/assessmentFakes';

const input = { actorAccountId: 'acc-me', assignmentId: 'a1' };

const cases = [
  ['missing', { assignments: [] }, 'NOT_FOUND'],
  ['removed', { assignments: [assignment({ removedAt: '2026-11-01' })] }, 'NOT_FOUND'],
  ['another reviewer', { assignments: [assignment({ reviewerId: 'x' })] }, 'FORBIDDEN'],
  ['draft review', { reviews: [{ ...review, status: 'DRAFT' as const }] }, 'VALIDATION_ERROR'],
  ['closed review', { reviews: [{ ...review, status: 'CLOSED' as const }] }, 'VALIDATION_ERROR'],
  [
    'sample loaded by someone else',
    { reviews: [{ ...review, isSample: true, createdBy: 'acc-loader' }] },
    'NOT_FOUND',
  ],
  ['submitted', { assignments: [assignment({ status: 'SUBMITTED' })] }, 'VALIDATION_ERROR'],
] as const;

describe.each(cases)('assessment access: %s', (_name, seed, code) => {
  it('is rejected by get, save and submit without writing', async () => {
    const dependencies = makeDependencies(seed);

    const results = await Promise.all([
      getAssessment(input, dependencies),
      saveAnswer({ ...input, questionId: 'r1-q1', rating: 3 }, dependencies),
      submitAssignment(input, dependencies),
    ]);

    for (const result of results) expect(result).toMatchObject({ ok: false, error: { code } });
    expect(dependencies.answers.saveAnswer).not.toHaveBeenCalled();
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
  });
});
