import type { GapDirection, HiddenPeopleView } from '../../../shared/types';

/**
 * Sentence with the number of the self vs peers gap (`value` = self minus peers).
 * TODO(D-11, provisional): only the `lower` wording comes from block 06; the others are
 * proposed (docs/DECISIONS.md, "Insights relativos").
 */
export const buildGapReading = (
  value: number | null,
  direction: GapDirection | null,
): string | null => {
  if (value === null || direction === null) return null;
  if (direction === 'EQUAL') return 'Peers rate the same as self-reviews';
  const abs = Math.abs(value).toFixed(1);
  const points = abs === '1.0' ? `${abs} point` : `${abs} points`;
  return `Peers rate ${points} ${direction === 'SELF_HIGHER' ? 'lower' : 'higher'} than self-reviews`;
};

/** Selected users whose peer data is hidden. Undefined when there is none. */
export const buildHiddenPeople = (hiddenCount: number): HiddenPeopleView | undefined =>
  hiddenCount < 1
    ? undefined
    : {
        count: hiddenCount,
        text: `${hiddenCount} ${hiddenCount === 1 ? 'user' : 'users'} hidden: fewer than 3 peer answers`,
      };
