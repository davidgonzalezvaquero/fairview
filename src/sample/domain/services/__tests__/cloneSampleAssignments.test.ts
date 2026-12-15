import type { RandomSource } from '../../../../assignment/domain/ports';
import type { Assignment } from '../../../../shared/types';
import { cloneSampleAssignments } from '../cloneSampleAssignments';
import { sequentialIds } from '../__fixtures__/sampleFakes';

const people = ['a', 'b', 'c', 'd', 'e'];

const original: readonly Assignment[] = people.flatMap((reviewee, index) => [
  {
    id: `s-${reviewee}`,
    reviewId: 'seed',
    revieweeId: reviewee,
    reviewerId: reviewee,
    type: 'SELF',
    status: 'NOT_STARTED',
  },
  ...(['A', 'B', 'C'] as const).map((label, offset): Assignment => ({
    id: `p-${reviewee}-${label}`,
    reviewId: 'seed',
    revieweeId: reviewee,
    reviewerId: people[(index + offset + 1) % people.length] as string,
    type: 'PEER',
    peerLabel: label,
    collaborationScore: 3,
    reason: 'Same team',
    status: 'NOT_STARTED',
  })),
]);

/** A source that rotates its answer, so two reviews do not get the same shuffle. */
const rotatingRandom = (start: number): RandomSource => {
  let counter = start;
  return { nextInt: (max) => counter++ % max };
};

const ids = { closed: ['c0', 'c1', 'c2', 'c3'], open: 'open' };

describe('cloneSampleAssignments', () => {
  const clone = (random: RandomSource = rotatingRandom(0)) =>
    cloneSampleAssignments(
      { closed: ids.closed.map(() => original), open: original },
      ids,
      sequentialIds(),
      random,
    );

  it('keeps the same pairs and reasons in the 5 reviews, with new ids and its own review id', () => {
    const { closed, open } = clone();
    const pair = (a: Assignment) => `${a.revieweeId}|${a.reviewerId}|${a.type}|${a.reason ?? ''}`;
    const expected = original.map(pair).sort();
    const sets = [...closed, open];
    expect(sets).toHaveLength(5);
    sets.forEach((set, index) => {
      expect(set.map(pair).sort()).toEqual(expected);
      expect(set.every((a) => a.reviewId === [...ids.closed, ids.open][index])).toBe(true);
    });
    const allIds = sets.flat().map((a) => a.id);
    expect(new Set(allIds).size).toBe(allIds.length);
    expect(allIds.some((id) => original.some((a) => a.id === id))).toBe(false);
  });

  it('submits most of each Closed review, never all of it, and leaves the Open one not started', () => {
    const { closed, open } = clone();
    for (const set of closed) {
      const submitted = set.filter((a) => a.status === 'SUBMITTED').length;
      expect(submitted / set.length).toBeGreaterThanOrEqual(0.8);
      expect(set.every((a) => a.status === 'SUBMITTED' || a.status === 'NOT_STARTED')).toBe(true);
    }
    expect(closed.flat().some((a) => a.status !== 'SUBMITTED')).toBe(true);
    expect(open.every((a) => a.status === 'NOT_STARTED')).toBe(true);
  });

  it('a reviewee loses at most one peer answer in a Closed review', () => {
    const { closed } = clone();
    for (const set of closed)
      for (const reviewee of people)
        expect(
          set.filter(
            (a) => a.type === 'PEER' && a.revieweeId === reviewee && a.status !== 'SUBMITTED',
          ).length,
        ).toBeLessThanOrEqual(1);
  });

  it('draws the labels again per review: the reviewer to label map differs between reviews (D-03)', () => {
    const { closed, open } = clone();
    const labelsOf = (set: readonly Assignment[]): string =>
      JSON.stringify(
        set
          .filter((a) => a.type === 'PEER')
          .map((a) => [a.revieweeId, a.reviewerId, a.peerLabel])
          .sort(),
      );
    const maps = [...closed, open].map(labelsOf);
    expect(new Set(maps).size).toBeGreaterThan(1);
    // No two consecutive reviews repeat the exact map with this source.
    for (let index = 1; index < maps.length; index += 1)
      expect(maps[index]).not.toBe(maps[index - 1]);
  });

  it('every reviewed person keeps A, B and C once each, with no gaps, in every review', () => {
    const { closed, open } = clone();
    for (const set of [...closed, open]) {
      for (const reviewee of people) {
        const labels = set
          .filter((a) => a.type === 'PEER' && a.revieweeId === reviewee)
          .map((a) => a.peerLabel)
          .sort();
        expect(labels).toEqual(['A', 'B', 'C']);
      }
    }
  });

  it('self assignments carry no label', () => {
    const { closed } = clone();
    expect(
      closed[0]!.filter((a) => a.type === 'SELF').every((a) => a.peerLabel === undefined),
    ).toBe(true);
  });

  it('only the random source decides the labels', () => {
    const first = clone(rotatingRandom(0));
    const second = clone(rotatingRandom(0));
    expect(first.closed[0]!.map((a) => a.peerLabel)).toEqual(
      second.closed[0]!.map((a) => a.peerLabel),
    );
  });
});
