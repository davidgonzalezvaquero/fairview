import type { EvidenceCounts, SourcedEvidenceType } from '../../../shared/types';
import type { EvidenceCandidate } from '../entities';

const MAX_TEXT_LENGTH = 100;
const DEFAULT_PAGE_SIZE = 10;

export interface SearchCandidatesOptions {
  readonly text: string;
  readonly types?: readonly SourcedEvidenceType[];
  readonly offset?: number;
  readonly pageSize?: number;
}

export interface SearchCandidatesResult {
  readonly items: readonly EvidenceCandidate[];
  /** Matches after the type filter. */
  readonly total: number;
  /** Matches per type, ignoring the type filter. */
  readonly counts: EvidenceCounts;
}

/** Lower-case and without accents, so "Comunicación" and "COMUNICACION" compare equal. */
const normalize = (value: string): string =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

const latest = (candidate: EvidenceCandidate): string =>
  candidate.activityDates.reduce((max, date) => (date > max ? date : max), '');

interface Match {
  readonly candidate: EvidenceCandidate;
  readonly titleHits: number;
}

/**
 * Lexical search over an already loaded collection: every word must appear in the title or
 * the description (plain `includes`, never a regex). Ranked by words found in the title,
 * then by most recent activity. Never calls an LLM.
 */
export const searchCandidates = (
  candidates: readonly EvidenceCandidate[],
  options: SearchCandidatesOptions,
): SearchCandidatesResult => {
  const words = normalize(options.text.trim().slice(0, MAX_TEXT_LENGTH))
    .split(/\s+/)
    .filter((word) => word.length > 0);

  const matches: Match[] = [];
  for (const candidate of candidates) {
    const title = normalize(candidate.title);
    const body = normalize(candidate.description ?? '');
    if (!words.every((word) => title.includes(word) || body.includes(word))) continue;
    matches.push({ candidate, titleHits: words.filter((word) => title.includes(word)).length });
  }
  matches.sort(
    (a, b) =>
      b.titleHits - a.titleHits || latest(b.candidate).localeCompare(latest(a.candidate)),
  );

  const counts: Partial<Record<SourcedEvidenceType, number>> = {};
  for (const { candidate } of matches) {
    counts[candidate.type] = (counts[candidate.type] ?? 0) + 1;
  }

  const wanted = options.types && options.types.length > 0 ? options.types : undefined;
  const filtered = matches
    .map((match) => match.candidate)
    .filter((candidate) => !wanted || wanted.includes(candidate.type));
  const offset = Math.max(0, Math.floor(options.offset ?? 0));
  const pageSize = options.pageSize ?? DEFAULT_PAGE_SIZE;

  return {
    items: filtered.slice(offset, offset + pageSize),
    total: filtered.length,
    counts,
  };
};
