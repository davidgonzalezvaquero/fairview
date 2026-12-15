import { buildMyAssignments } from '../buildMyAssignments';
import {
  answer,
  assignment,
  makeDependencies,
  question,
  review,
} from '../__fixtures__/assessmentFakes';

const input = { actorAccountId: 'acc-me' };

describe('buildMyAssignments', () => {
  it('lists pending tasks with Self first, progress and no accountId', async () => {
    const dependencies = makeDependencies({
      assignments: [
        assignment(),
        assignment({ id: 'a2', type: 'SELF', revieweeId: 'acc-me', peerLabel: undefined }),
        assignment({ id: 'a3', status: 'SUBMITTED' }),
        assignment({ id: 'a4', removedAt: '2026-11-01' }),
      ],
      answers: [answer('r1-q1')],
    });

    const result = await buildMyAssignments(input, dependencies);

    expect(result).toMatchObject({
      ok: true,
      value: {
        reviews: [
          {
            reviewId: 'r1',
            pendingCount: 2,
            tasks: [
              { assignmentId: 'a2', type: 'SELF', status: 'NOT_STARTED', answeredCount: 0 },
              { assignmentId: 'a1', status: 'IN_PROGRESS', answeredCount: 1, questionCount: 2 },
            ],
          },
        ],
      },
    });
    expect(JSON.stringify(result)).not.toContain('acc-');
  });

  it('shows only Open reviews with pending tasks, closest deadline first', async () => {
    const dependencies = makeDependencies({
      reviews: [
        review,
        { ...review, id: 'r2', windowCloses: '2026-12-01' },
        { ...review, id: 'r3', status: 'DRAFT' },
        { ...review, id: 'r4', status: 'CLOSED' },
        { ...review, id: 'r5' },
      ],
      assignments: [
        assignment(),
        assignment({ id: 'a2', reviewId: 'r2' }),
        assignment({ id: 'a3', reviewId: 'r3' }),
        assignment({ id: 'a4', reviewId: 'r4' }),
        assignment({ id: 'a5', reviewId: 'r5', status: 'SUBMITTED' }),
      ],
      questions: [question(1), question(1, 'r2')],
    });

    const result = await buildMyAssignments(input, dependencies);

    expect(result.ok && result.value.reviews.map((card) => card.reviewId)).toEqual(['r2', 'r1']);
  });

  it('shows a sample only to whoever loaded it, flagged as Sample', async () => {
    const sample = { ...review, isSample: true, createdBy: 'acc-me' };
    const own = await buildMyAssignments(
      input,
      makeDependencies({
        reviews: [sample],
        assignments: [assignment()],
        questions: [question(1)],
      }),
    );
    expect(own).toMatchObject({
      ok: true,
      value: { reviews: [{ reviewId: 'r1', isSample: true }] },
    });

    const other = await buildMyAssignments(
      input,
      makeDependencies({
        reviews: [{ ...sample, createdBy: 'acc-other' }],
        assignments: [assignment()],
        questions: [question(1)],
      }),
    );
    expect(other).toEqual({ ok: true, value: { reviews: [] } });
  });

  it('filters by reviewId', async () => {
    const result = await buildMyAssignments({ ...input, reviewId: 'other' }, makeDependencies());

    expect(result).toEqual({ ok: true, value: { reviews: [] } });
  });

  it('fails instead of using an accountId when a name is missing', async () => {
    const result = await buildMyAssignments(input, makeDependencies({ names: new Map() }));

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(JSON.stringify(result)).not.toContain('acc-');
  });
});
