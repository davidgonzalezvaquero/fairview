import type { ThemeDraft } from '../../rovo/domain/entities';
import type { CrossPeriodThemeView, ThemeTrend, ThemeTone } from '../../shared/types';

/** Validation of the theme JSON read back from SQL. Anything unexpected reads as absent. */

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isTone = (value: unknown): value is ThemeTone => value === 'CONCERN' || value === 'STRENGTH';

const isTrend = (value: unknown): value is ThemeTrend =>
  value === 'UP' || value === 'STABLE' || value === 'DOWN';

export const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return undefined;
  }
};

export const toDraft = (value: unknown): ThemeDraft | null => {
  if (!isRecord(value)) return null;
  const { title, tone, refs } = value;
  if (!isString(title) || !isTone(tone) || !Array.isArray(refs) || !refs.every(isString)) {
    return null;
  }
  return { title, tone, refs };
};

export const toRefEntry = (value: unknown): [string, string] | null =>
  Array.isArray(value) && value.length === 2 && isString(value[0]) && isString(value[1])
    ? [value[0], value[1]]
    : null;

export const toCrossPeriodTheme = (value: unknown): CrossPeriodThemeView | null => {
  if (!isRecord(value)) return null;
  const { title, tone, trend } = value;
  return isString(title) && isTone(tone) && isTrend(trend) ? { title, tone, trend } : null;
};

/** All items mapped, or null when any is invalid. */
export const mapAll = <T>(value: unknown, map: (item: unknown) => T | null): T[] | null => {
  if (!Array.isArray(value)) return null;
  const items: T[] = [];
  for (const item of value) {
    const mapped = map(item);
    if (mapped === null) return null;
    items.push(mapped);
  }
  return items;
};

export const readThemesObject = (value: unknown): Record<string, unknown> | null =>
  isRecord(value) ? value : null;
