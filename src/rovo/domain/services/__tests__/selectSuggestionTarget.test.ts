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

  describe('identifiers that are nothing of the actor', () => {
    const foreign = assignment({
      id: 'a-foreign',
      reviewId: 'r2',
      reviewerId: 'acc-other',
      revieweeId: 'acc-other-reviewee',
    });
    const seed = {
      assignments: [assignment(), foreign],
      reviews: [review, { ...review, id: 'r2', name: 'Other review' }],
      questions: [question(1), question(1, 'r2')],
    };
    const ownList = {
      ok: true,
      value: {
        kind: 'CHOICES',
        choices: [
          {
            reviewId: 'r1',
            assignmentId: 'a1',
            questionId: 'r1-q1',
            reviewName: 'H2 review',
            revieweeName: 'Lucía Gómez',
            competency: 'Delivery',
          },
        ],
      },
    };

    it.each([
      { assignmentId: 'a-foreign' },
      { assignmentId: 'a-unknown' },
      { reviewId: 'r2' },
      { reviewId: 'r-unknown' },
      { questionId: 'r2-q1' },
      { questionId: 'q-unknown' },
      { assignmentId: 'a1', reviewId: 'r2' },
      { assignmentId: 'a1', questionId: 'r2-q1' },
    ])('lists the own pending ones without choosing (%o)', async (inputs) => {
      const result = await selectSuggestionTarget({ ...actor, ...inputs }, makeDependencies(seed));

      expect(result).toStrictEqual(ownList);
    });

    it('treats a removed assignment as unknown', async () => {
      const removed = assignment({ id: 'a-removed', removedAt: '2026-11-01' });
      const deps = makeDependencies({ ...seed, assignments: [assignment(), removed] });

      await expect(
        selectSuggestionTarget({ ...actor, assignmentId: 'a-removed' }, deps),
      ).resolves.toStrictEqual(ownList);
    });

    it.each([{ assignmentId: 'a1' }, { assignmentId: 'a-unknown' }, { reviewId: 'r1' }])(
      'finds nothing for a user with nothing pending (%o)',
      async (inputs) => {
        const result = await selectSuggestionTarget(
          { actorAccountId: 'acc-intruder', ...inputs },
          makeDependencies(),
        );

        expect(result).toStrictEqual({
          ok: false,
          error: { code: 'NOT_FOUND', message: 'No pending assessment found' },
        });
      },
    );

    it('does not turn an internal failure into a list', async () => {
      const deps = makeDependencies(seed);
      deps.assignments.listByReviewer.mockRejectedValue(new Error('down'));

      await expect(
        selectSuggestionTarget({ ...actor, assignmentId: 'a-unknown' }, deps),
      ).rejects.toThrow('down');
    });
  });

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

  describe('sample reviews (D-07)', () => {
    const sample = { ...review, isSample: true, createdBy: 'acc-loader' };

    it('works on the open sample of whoever loaded it', async () => {
      const deps = makeDependencies({
        assignments: [assignment({ reviewerId: 'acc-loader' })],
        reviews: [sample],
        questions: [question(1)],
      });

      await expect(
        selectSuggestionTarget({ actorAccountId: 'acc-loader' }, deps),
      ).resolves.toMatchObject({ ok: true, value: { kind: 'TARGET', reviewId: 'r1' } });
    });

    it('finds nothing in the open sample of somebody else', async () => {
      const deps = makeDependencies({ reviews: [sample] });

      await expect(selectSuggestionTarget(actor, deps)).resolves.toMatchObject({
        ok: false,
        error: { code: 'NOT_FOUND' },
      });
    });
  });
});
