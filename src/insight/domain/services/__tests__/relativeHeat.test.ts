import type { InsightAnswer } from '../../entities';
import { bandOfDelta, referenceAverageOf, relativeCellOf } from '../relativeHeat';

const answers = (...ratings: readonly number[]): InsightAnswer[] =>
  ratings.map(
    (rating, index) =>
      ({
        id: `a${index}`,
        assignmentId: 'x',
        questionId: 'q1',
        rating,
        hasEvidence: false,
      }) as unknown as InsightAnswer,
  );

describe('bandOfDelta', () => {
  it.each([
    [-1.2, 'CLEARLY_LOWER'],
    [-0.5, 'CLEARLY_LOWER'],
    [-0.4, 'SLIGHTLY_LOWER'],
    [-0.3, 'SLIGHTLY_LOWER'],
    [-0.2, 'SLIGHTLY_LOWER'],
    [-0.1, 'SIMILAR_OR_HIGHER'],
    [0, 'SIMILAR_OR_HIGHER'],
    [0.8, 'SIMILAR_OR_HIGHER'],
  ] as const)('puts %p in %s', (delta, band) => {
    expect(bandOfDelta(delta)).toBe(band);
  });
});

describe('relativeCellOf', () => {
  it('returns value, delta and band', () => {
    expect(relativeCellOf(answers(3, 3, 3), 3.7)).toEqual({
      value: 3,
      delta: -0.7,
      band: 'CLEARLY_LOWER',
    });
  });

  it('computes the delta over rounded values, not raw ones', () => {
    // 3.04 rounds to 3.0 and 3.55 to 3.6 (halves round up): the delta shown is -0.6.
    const cell = relativeCellOf(
      answers(3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 3, 4),
      3.6,
    );
    expect(cell).toEqual({ value: 3.1, delta: -0.5, band: 'CLEARLY_LOWER' });
    expect(relativeCellOf(answers(3), 3.6)?.delta).toBe(-0.6);
  });

  it('is null without reference or without answers', () => {
    expect(relativeCellOf(answers(4, 4, 4), null)).toBeNull();
    expect(relativeCellOf([], 3.5)).toBeNull();
  });

  it('is similar when the group equals the reference', () => {
    expect(relativeCellOf(answers(4), 4)).toEqual({
      value: 4,
      delta: 0,
      band: 'SIMILAR_OR_HIGHER',
    });
  });
});

describe('referenceAverageOf', () => {
  it('averages to one decimal and is null when empty', () => {
    expect(referenceAverageOf(answers(3, 4, 4))).toBe(3.7);
    expect(referenceAverageOf([])).toBeNull();
  });
});
