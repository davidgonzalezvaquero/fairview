import { formatOwner } from '../formatOwner';

const peer = (revieweeName: string) => ({ type: 'PEER', revieweeName }) as const;
const self = { type: 'SELF', revieweeName: 'Ana García' } as const;

describe('formatOwner', () => {
  it('says "your" for a self review, ignoring the name', () => {
    expect(formatOwner(self, { capitalized: false })).toBe('your');
  });

  it('capitalizes "your" at the start of a sentence', () => {
    expect(formatOwner(self, { capitalized: true })).toBe('Your');
  });

  it('uses the first name with a possessive for a peer review', () => {
    expect(formatOwner(peer('Ana García'), { capitalized: false })).toBe('Ana’s');
  });

  it('always writes the typographic apostrophe', () => {
    expect(formatOwner(peer('Ana García'), { capitalized: true })).toBe('Ana’s');
  });

  it('keeps a single name as it is', () => {
    expect(formatOwner(peer('Ana'), { capitalized: true })).toBe('Ana’s');
  });

  it('keeps the casing of a name even when capitalized is requested', () => {
    expect(formatOwner(peer('ana lópez'), { capitalized: true })).toBe('ana’s');
  });

  it('adds "s" even after a name that ends in s', () => {
    expect(formatOwner(peer('Carlos Ruiz'), { capitalized: false })).toBe('Carlos’s');
  });

  it('falls back to a bare possessive when the name is empty', () => {
    expect(formatOwner(peer(''), { capitalized: false })).toBe('’s');
  });
});
