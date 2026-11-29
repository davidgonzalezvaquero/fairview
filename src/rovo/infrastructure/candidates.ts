import type { EvidenceCandidate, EvidencePeriod } from '../../evidence/domain/entities';
import type { EvidenceLookup, EvidenceSearchQuery } from '../../evidence/domain/ports';

export const toDay = (value: string): string => value.slice(0, 10);

export const isInPeriod = (date: string, period: EvidencePeriod): boolean =>
  toDay(date) >= toDay(period.periodFrom) && toDay(date) <= toDay(period.periodTo);

export const compactDates = (...dates: readonly (string | null | undefined)[]): string[] =>
  dates.filter((date): date is string => typeof date === 'string' && date.length > 0);

const latest = (candidate: EvidenceCandidate): string =>
  candidate.activityDates.reduce((max, date) => (date > max ? date : max), '');

/**
 * Drops repeated URLs (PR numbers repeat across repositories) and items without activity in the period before applying the
 * limit, most recent first. The domain applies the period rule again.
 */
export const selectCandidates = (
  candidates: readonly EvidenceCandidate[],
  query: EvidenceSearchQuery,
): readonly EvidenceCandidate[] => {
  const unique = new Map(candidates.map((item) => [item.url, item]));
  return [...unique.values()]
    .filter((item) => item.activityDates.some((date) => isInPeriod(date, query)))
    .sort((a, b) => latest(b).localeCompare(latest(a)))
    .slice(0, query.limit);
};

export const parseWebUrl = (value: string): URL | undefined => {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' || url.protocol === 'http:' ? url : undefined;
  } catch {
    return undefined;
  }
};

const comparable = (value: string): string | undefined => {
  const url = parseWebUrl(value);
  return url ? `${url.host}${url.pathname.replace(/\/+$/, '')}${url.search}` : undefined;
};

export const isSameUrl = (a: string, b: string): boolean => {
  const left = comparable(a);
  return left !== undefined && left === comparable(b);
};

export const found = (candidate: EvidenceCandidate): EvidenceLookup => ({
  kind: 'FOUND',
  candidate,
});
