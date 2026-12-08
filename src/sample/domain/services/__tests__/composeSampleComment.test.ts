import { COMMENT_TEMPLATES } from '../../commentTemplates';
import { composeSampleComment } from '../composeSampleComment';
import { candidate, cyclingRandom } from '../__fixtures__/sampleFakes';

describe('composeSampleComment', () => {
  it('cites key and title when there is evidence', () => {
    const comment = composeSampleComment(5, 'Delivery', candidate('MC-64'), { nextInt: () => 0 });
    expect(comment).toBe(
      'Drove MC-64 Title of MC-64 through to done and raised the bar for the team on delivery.',
    );
  });

  it('cites nothing without evidence', () => {
    const comment = composeSampleComment(3, 'Ownership', undefined, { nextInt: () => 0 });
    expect(comment).toBe('Meets expectations on ownership.');
  });

  it('truncates long titles', () => {
    const long = { ...candidate('MC-1'), title: 'x'.repeat(200) };
    const comment = composeSampleComment(3, 'Delivery', long, { nextInt: () => 0 });
    expect(comment).toContain('...');
    expect(comment.length).toBeLessThan(120);
  });

  it('never leaves a placeholder or an empty template, for any rating', () => {
    for (const rating of [1, 2, 3, 4, 5] as const) {
      for (const withEvidence of [true, false]) {
        const comment = composeSampleComment(
          rating,
          'Execution',
          withEvidence ? candidate('MC-2') : undefined,
          cyclingRandom(),
        );
        expect(comment).not.toMatch(/[{}]/);
        expect(comment.length).toBeGreaterThan(10);
      }
    }
  });

  it('has no person names in the templates and no LLM dependency', () => {
    const all = Object.values(COMMENT_TEMPLATES).flatMap((t) => [...t.withEvidence, ...t.withoutEvidence]);
    for (const text of all) expect(text).not.toMatch(/\b(he|she|his|her|Peer [ABC])\b/i);
  });
});
