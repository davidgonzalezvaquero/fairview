import {
  assignment,
  makeDependencies,
  question,
  review,
} from '../../../../answer/domain/services/__fixtures__/assessmentFakes';
import { selectSuggestionTarget } from '../selectSuggestionTarget';

const actor = { actorAccountId: 'acc-me' };

describe('selectSuggestionTarget', () => {
  it('uses the only pending assessment and question', async () => {
    const deps = makeDependencies({ questions: [question(1)] });

    await expect(selectSuggestionTarget(actor, deps)).resolves.toEqual({
      ok: true,
      value: { kind: 'TARGET', reviewId: 'r1', assignmentId: 'a1', questionId: 'r1-q1' },
    });
  });

  it('lists only the own pending assessments when there are several', async () => {
    const deps = makeDependencies({
      assignments: [
        assignment(),
        assignment({ id: 'a-done', status: 'SUBMITTED' }),
        assignment({ id: 'a-removed', removedAt: '2026-11-01' }),
        assignment({ id: 'a-other', reviewerId: 'acc-other' }),
      ],
    });

    const result = await selectSuggestionTarget(actor, deps);

    expect(result).toEqual({
      ok: true,
      value: {
        kind: 'CHOICES',
        choices: ['r1-q1', 'r1-q2'].map((questionId) => ({
          reviewId: 'r1',
          assignmentId: 'a1',
          questionId,
          reviewName: 'H2 review',
          revieweeName: 'Lucía Gómez',
          competency: 'Delivery',
        })),
      },
    });
    expect(JSON.stringify(result)).not.toMatch(/acc-/);
  });

  it('narrows the choice with questionId', async () => {
    const result = await selectSuggestionTarget(
      { ...actor, questionId: 'r1-q2' },
      makeDependencies(),
    );

    expect(result).toMatchObject({ ok: true, value: { kind: 'TARGET', questionId: 'r1-q2' } });
  });

  it.each([{ assignmentId: 'a1' }, { reviewId: 'r1' }])(
    'forbids another user (%o)',
    async (inputs) => {
      const result = await selectSuggestionTarget(
        { actorAccountId: 'acc-intruder', ...inputs },
        makeDependencies(),
      );

      expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    },
  );

  it('finds nothing in a review that is not open', async () => {
    const deps = makeDependencies({ reviews: [{ ...review, status: 'CLOSED' }] });

    await expect(selectSuggestionTarget(actor, deps)).resolves.toMatchObject({
      ok: false,
      error: { code: 'NOT_FOUND' },
    });
  });

  it('does not offer a choice without the reviewee name', async () => {
    const deps = makeDependencies({ names: new Map() });

    await expect(selectSuggestionTarget(actor, deps)).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });
});
