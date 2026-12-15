import type { AssignmentType, Result } from '../../../../shared/types';
import type { Rating } from '../../entities';
import { parseEvidenceUrl, ratingsRequiringEvidence, validateEvidence } from '../validateEvidence';

const check = (assignmentType: AssignmentType, rating: Rating, evidenceCount = 0): Result<true> =>
  validateEvidence({ assignmentType, rating, evidenceCount });

describe('validateEvidence', () => {
  it.each([1, 5] as const)('rejects a peer %i without evidence', (rating) => {
    expect(check('PEER', rating)).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(check('PEER', rating, 1)).toEqual({ ok: true, value: true });
  });

  it.each([2, 3, 4] as const)('does not require evidence for a peer %i', (rating) => {
    expect(check('PEER', rating)).toEqual({ ok: true, value: true });
  });

  it.each([1, 2, 3, 4, 5] as const)('does not require evidence for a self %i', (rating) => {
    expect(check('SELF', rating)).toEqual({ ok: true, value: true });
  });

  it('lists the ratings per assignment type', () => {
    expect(ratingsRequiringEvidence('PEER')).toEqual([1, 5]);
    expect(ratingsRequiringEvidence('SELF')).toEqual([]);
  });
});

describe('parseEvidenceUrl', () => {
  it('accepts http and https links', () => {
    expect(parseEvidenceUrl(' https://example.com/a ')).toEqual({
      ok: true,
      value: 'https://example.com/a',
    });
    expect(parseEvidenceUrl('http://example.com/a').ok).toBe(true);
  });

  it.each([
    'javascript:alert(1)',
    'data:text/html,x',
    'ftp://example.com',
    'https://site.atlassian.net@evil.example/a',
    'https://user:secret@example.com/a',
    '/browse/FV-1',
    '',
    `https://example.com/${'a'.repeat(2048)}`,
    42,
    undefined,
  ])('rejects %p', (url) => {
    expect(parseEvidenceUrl(url)).toMatchObject({ ok: false });
  });
});
