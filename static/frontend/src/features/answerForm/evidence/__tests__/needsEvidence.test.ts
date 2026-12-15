import { needsEvidence } from '../needsEvidence';

describe('needsEvidence', () => {
  it('is true for a rating that requires evidence when nothing is attached', () => {
    expect(needsEvidence(5, [1, 5], 0)).toBe(true);
    expect(needsEvidence(1, [1, 5], 0)).toBe(true);
  });

  it('is false once at least one item is attached', () => {
    expect(needsEvidence(5, [1, 5], 1)).toBe(false);
    expect(needsEvidence(5, [1, 5], 3)).toBe(false);
  });

  it('is false for a rating that does not require evidence', () => {
    expect(needsEvidence(3, [1, 5], 0)).toBe(false);
  });

  it('is false when there is no rating yet', () => {
    expect(needsEvidence(undefined, [1, 5], 0)).toBe(false);
  });

  it('is false when no rating requires evidence, as in a self review', () => {
    expect(needsEvidence(5, [], 0)).toBe(false);
  });
});
