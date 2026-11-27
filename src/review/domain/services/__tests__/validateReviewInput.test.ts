import type { SaveDraftReviewInput } from '../../ports';
import { normalizeQuestions, validateReviewInput } from '../validateReviewInput';

const validInput = (): SaveDraftReviewInput => ({
  actorAccountId: 'acc-hr',
  name: 'Q1 2027 Performance Review',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  questions: [{ title: 'Execution', competency: 'Execution' }],
});

describe('validateReviewInput', () => {
  it('accepts a complete draft review', () => {
    expect(validateReviewInput(validInput()).ok).toBe(true);
  });

  it('rejects an inverted period under review', () => {
    const result = validateReviewInput({ ...validInput(), periodFrom: '2027-04-01' });
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Period From must be before To' },
    });
  });

  it('rejects an inverted review window', () => {
    const result = validateReviewInput({ ...validInput(), windowOpens: '2027-04-16' });
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'Window Opens must be before Closes' },
    });
  });

  it('rejects a review without teams', () => {
    const result = validateReviewInput({ ...validInput(), teamIds: [] });
    expect(result.ok).toBe(false);
  });

  it('rejects a review whose questions are all blank template rows', () => {
    const result = validateReviewInput({
      ...validInput(),
      questions: [
        { title: 'Execution', competency: 'Execution' },
        { title: '', competency: '' },
      ],
    });
    expect(result.ok).toBe(true);

    const blank = validateReviewInput({
      ...validInput(),
      questions: [{ title: '', competency: '' }],
    });
    expect(blank).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });

  it('ignores blank template rows when normalising questions', () => {
    expect(
      normalizeQuestions([
        { title: 'Execution', competency: 'Execution' },
        { title: '', competency: '' },
        { title: 'Delivery', competency: 'Delivery' },
      ]),
    ).toHaveLength(2);
  });
});
