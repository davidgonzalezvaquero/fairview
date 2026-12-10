import type { Review } from '../../../../shared/types';
import type { IdProvider, ReviewRepository, SaveDraftReviewInput } from '../../ports';
import { saveDraftReview } from '../saveDraftReview';

const input = (): SaveDraftReviewInput => ({
  actorAccountId: 'acc-hr',
  name: 'Q1 2027 Performance Review',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1', 'team-2'],
  questions: [
    { title: 'Execution', competency: 'Execution' },
    { title: '', competency: '' },
    { title: 'Delivery', competency: 'Delivery' },
  ],
});

const ids: IdProvider = { newId: () => 'new-id' };

const repository = (existing?: Review): ReviewRepository => ({
  listReviews: async () => [],
  getReview: async () => existing ?? null,
  saveDraft: async (review) => review,
  listQuestions: async () => [],
});

describe('saveDraftReview', () => {
  it('creates a Draft with generated ids and only non-blank questions', async () => {
    const saved = jest.fn(repository().saveDraft);
    const result = await saveDraftReview(input(), {
      repository: { ...repository(), saveDraft: saved },
      ids,
    });

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.value.review).toMatchObject({
      id: 'new-id',
      status: 'DRAFT',
      createdBy: 'acc-hr',
    });
    expect(result.value.recalculateAssignments).toBe(true);
    const questions = saved.mock.calls[0]?.[1] ?? [];
    expect(questions.map((question) => question.title)).toEqual(['Execution', 'Delivery']);
    expect(questions.map((question) => question.order)).toEqual([1, 2]);
    expect(questions.every((question) => question.scaleMin === 1 && question.scaleMax === 5)).toBe(
      true,
    );
  });

  it('keeps the title and stores the competency with its spaces collapsed', async () => {
    const saved = jest.fn(repository().saveDraft);
    await saveDraftReview(
      {
        ...input(),
        questions: [
          { id: 'q1', title: ' Delivers on commitments ', competency: '  Team   work ' },
          { title: 'Owns the outcome', competency: 'Ownership' },
        ],
      },
      { repository: { ...repository(), saveDraft: saved }, ids },
    );
    const questions = saved.mock.calls[0]?.[1] ?? [];
    expect(questions.map((question) => question.title)).toEqual([
      'Delivers on commitments',
      'Owns the outcome',
    ]);
    expect(questions.map((question) => question.competency)).toEqual(['Team work', 'Ownership']);
  });

  it('recalculates only when period or teams change', async () => {
    const previous: Review = {
      ...input(),
      id: 'review-1',
      status: 'DRAFT',
      createdBy: 'acc-hr',
    };

    const same = await saveDraftReview(
      { ...input(), id: 'review-1' },
      { repository: repository(previous), ids },
    );
    expect(same.ok && same.value.recalculateAssignments).toBe(false);

    const newPeriod = await saveDraftReview(
      { ...input(), id: 'review-1', periodFrom: '2027-02-01' },
      { repository: repository(previous), ids },
    );
    expect(newPeriod.ok && newPeriod.value.recalculateAssignments).toBe(true);

    const newTeams = await saveDraftReview(
      { ...input(), id: 'review-1', teamIds: ['team-2', 'team-1'] },
      { repository: repository(previous), ids },
    );
    expect(newTeams.ok && newTeams.value.recalculateAssignments).toBe(true);
  });

  it('rejects edits of a non-Draft review', async () => {
    const open: Review = {
      ...input(),
      id: 'review-1',
      status: 'OPEN',
      createdBy: 'acc-hr',
    };
    const result = await saveDraftReview(
      { ...input(), id: 'review-1' },
      { repository: repository(open), ids },
    );
    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });
});
