import type { EvidenceInput, Result } from '../../../shared/types';
import { logError } from '../../../shared/logError';
import { err, ok } from '../../../shared/result';
import type { Evidence, EvidencePeriod, SourcedEvidenceType } from '../entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
  FilterEvidenceByPeriod,
} from '../ports';
import { parseEvidenceUrl } from './validateEvidence';

export type ResolvedEvidence = Omit<Evidence, 'id' | 'answerId'>;

/** Provisional budget (block2 contract). */
const SOURCE_TIMEOUT_MS = 8_000;
const CANDIDATES_PER_SOURCE = 10;
const MAX_TITLE_LENGTH = 500;
/** Pasted links verified against the period; any other one, Confluence included, is not (D-08). */
const MANUAL_LINK_SOURCES: readonly SourcedEvidenceType[] = ['JIRA'];
const REJECTED_LINK =
  "This link can't be added. It's outside the review period or can't be checked.";

const truncateTitle = (title: string): string =>
  Array.from(title).slice(0, MAX_TITLE_LENGTH).join('');

/** Undefined when the source fails or is too slow. */
const lookUp = async (
  source: EvidenceSource,
  url: string,
  query: EvidenceSearchQuery,
): Promise<EvidenceLookup | undefined> => {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error('Timeout')), SOURCE_TIMEOUT_MS);
  });
  try {
    return await Promise.race([source.findByUrl(url, query), timeout]);
  } catch (error) {
    logError(`evidence source ${source.type}`, error);
    return undefined;
  } finally {
    clearTimeout(timer);
  }
};

/**
 * Turns a client URL into trusted evidence. Type, title and external id come from the
 * source that recognises it; only a manual link that no source recognises stays `LINK`.
 */
export const resolveEvidence = async (
  input: EvidenceInput & EvidencePeriod & { readonly subjectAccountId: string },
  dependencies: {
    readonly sources: readonly EvidenceSource[];
    readonly filterByPeriod: FilterEvidenceByPeriod;
  },
): Promise<Result<ResolvedEvidence>> => {
  const parsed = parseEvidenceUrl(input.url);
  if (!parsed.ok) return parsed;

  const query: EvidenceSearchQuery = {
    periodFrom: input.periodFrom,
    periodTo: input.periodTo,
    subjectAccountId: input.subjectAccountId,
    limit: CANDIDATES_PER_SOURCE,
  };
  const sources = input.suggestedByRovo
    ? dependencies.sources
    : dependencies.sources.filter((source) => MANUAL_LINK_SOURCES.includes(source.type));
  const lookups = await Promise.all(sources.map((source) => lookUp(source, parsed.value, query)));

  const found = lookups.flatMap((lookup) => (lookup?.kind === 'FOUND' ? [lookup.candidate] : []));
  const [candidate] = dependencies.filterByPeriod(found, query);
  if (candidate) {
    const url = parseEvidenceUrl(candidate.url);
    if (!url.ok) return err('VALIDATION_ERROR', REJECTED_LINK);
    return ok({
      type: candidate.type,
      externalId: candidate.externalId,
      title: truncateTitle(candidate.title),
      url: url.value,
      suggestedByRovo: input.suggestedByRovo,
    });
  }

  if (found.length > 0 || lookups.some((lookup) => lookup?.kind === 'UNVERIFIABLE')) {
    return err('VALIDATION_ERROR', REJECTED_LINK);
  }
  // A failed source may be the owner of the URL: never accept it unchecked.
  if (lookups.includes(undefined)) return err('INTERNAL_ERROR', 'Unable to check this link');
  if (input.suggestedByRovo) return err('VALIDATION_ERROR', REJECTED_LINK);

  return ok({
    type: 'LINK',
    title: truncateTitle(parsed.value),
    url: parsed.value,
    suggestedByRovo: false,
  });
};
