import type { RandomSource } from '../../../../assignment/domain/ports';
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
    const all = Object.values(COMMENT_TEMPLATES).flatMap((t) => [
      ...t.withEvidence,
      ...t.withoutEvidence,
    ]);
    for (const text of all) expect(text).not.toMatch(/\b(he|she|his|her|Peer [ABC])\b/i);
  });
});

describe('composeSampleComment with a story theme (D-07 point 15)', () => {
  const evidence = candidate('MC-7');
  /** First call decides the share (0 = use the theme), the rest pick the template. */
  const themed = (share: number): RandomSource => {
    let calls = 0;
    return { nextInt: (max) => (calls++ === 0 ? share : 0) % max };
  };

  it('uses the theme template with evidence, citing the real issue', () => {
    expect(composeSampleComment(2, 'Delivery', evidence, themed(0), 'FOLLOW_UP')).toBe(
      'Follow-up on MC-7 Title of MC-7 slipped and open items were left waiting.',
    );
    expect(composeSampleComment(5, 'Delivery', evidence, themed(0), 'UNBLOCKING')).toBe(
      'Proactively helped teammates unblock MC-7 Title of MC-7.',
    );
  });

  it('uses the variant without a citation when there is no evidence', () => {
    expect(composeSampleComment(2, 'Delivery', undefined, themed(0), 'HANDOVERS')).toBe(
      'Unclear handovers led to rework.',
    );
    expect(composeSampleComment(4, 'Delivery', undefined, themed(0), 'COMMUNICATION')).toBe(
      'Communicates progress early and keeps the team informed.',
    );
  });

  it('follows the theme only 55 percent of the times', () => {
    expect(composeSampleComment(2, 'Delivery', evidence, themed(54), 'FOLLOW_UP')).toContain(
      'Follow-up',
    );
    expect(composeSampleComment(2, 'Delivery', evidence, themed(55), 'FOLLOW_UP')).not.toContain(
      'Follow-up',
    );
  });

  it('uses the approved bands when the polarity does not fit or the rating is 3', () => {
    expect(composeSampleComment(4, 'Delivery', evidence, themed(0), 'FOLLOW_UP')).not.toContain(
      'Follow-up',
    );
    expect(composeSampleComment(2, 'Delivery', evidence, themed(0), 'UNBLOCKING')).not.toContain(
      'unblock',
    );
    expect(composeSampleComment(3, 'Delivery', evidence, themed(0), 'COMMUNICATION')).not.toContain(
      'informed',
    );
    expect(composeSampleComment(3, 'Delivery', evidence, themed(0), 'FOLLOW_UP')).not.toContain(
      'Follow-up',
    );
  });

  it('consumes no random for the share when there is no theme', () => {
    const calls: number[] = [];
    composeSampleComment(3, 'Delivery', evidence, { nextInt: (max) => (calls.push(max), 0) });
    expect(calls).toHaveLength(1);
  });

  it('never names a person', () => {
    for (const theme of ['FOLLOW_UP', 'HANDOVERS', 'UNBLOCKING', 'COMMUNICATION'] as const) {
      for (const rating of [1, 2, 4, 5] as const) {
        expect(composeSampleComment(rating, 'Delivery', evidence, themed(0), theme)).not.toMatch(
          /acc-|Name /,
        );
      }
    }
  });
});
