/** Display formatting only: every value arrives already calculated by the backend. */
import type { GapDirection } from '@shared/types';

const EMPTY = '—';

export const GAP_DETAIL: Readonly<Record<GapDirection, string>> = {
  SELF_HIGHER: 'People rate themselves higher',
  PEERS_HIGHER: 'People rate themselves lower',
  EQUAL: 'No difference',
};

export const formatValue = (value: number | null): string =>
  value === null ? EMPTY : value.toFixed(1);

/** The sign follows the shown (rounded) value, so -0.04 reads `+0.0`, not `−0.0`. */
export const formatSigned = (value: number | null): string => {
  if (value === null) return EMPTY;
  const shown = Number(value.toFixed(1));
  return `${shown < 0 ? '−' : '+'}${Math.abs(shown).toFixed(1)}`;
};

export const formatPercent = (value: number | null): string =>
  value === null ? EMPTY : `${value}%`;

/** A gap that is the mean of several people says so (Improvements v3, 05). */
export const formatGapAverage = (value: number | null): string =>
  value === null ? formatSigned(value) : `${formatSigned(value)} AVG`;
