import type { EvidenceInput, Result, ResultError } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Evidence, EvidencePeriod } from '../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../evidence/domain/ports';
import {
  resolveEvidence,
  type ResolvedEvidence,
} from '../../../evidence/domain/services/resolveEvidence';
import { parseEvidenceUrl } from '../../../evidence/domain/services/validateEvidence';

/** Provisional limits (block2 contract). */
const MAX_EVIDENCE_PER_ANSWER = 20;
export const MAX_NEW_URLS_PER_SAVE = 5;

/** A saved row that stays as it is (it has an id), or a newly verified one. */
export type AnswerEvidence = ResolvedEvidence & { readonly id?: string };

export interface ResolvedAnswerEvidence {
  readonly evidence: readonly AnswerEvidence[];
  /** Links whose saved URL differs from the one sent. `requested` is not normalised. */
  readonly renamed: readonly { readonly requested: string; readonly saved: string }[];
}

const isEvidenceInput = (value: unknown): value is EvidenceInput =>
  typeof value === 'object' &&
  value !== null &&
  'url' in value &&
  typeof value.url === 'string' &&
  'suggestedByRovo' in value &&
  typeof value.suggestedByRovo === 'boolean';

/** A link as the client sent it, with its normalised URL when it is a valid one. */
interface SentLink {
  readonly sent: string;
  readonly url?: string;
}

/** The error for refused links; `rejectedUrls` repeats them exactly as sent. */
const rejection = (
  error: ResultError['error'],
  links: readonly SentLink[],
  isRejected: (link: SentLink) => boolean,
): ResultError => ({
  ok: false,
  error: {
    ...error,
    rejectedUrls: [...new Set(links.filter(isRejected).map((link) => link.sent))],
  },
});

const normalise = (url: string): string => {
  const parsed = parseEvidenceUrl(url);
  return parsed.ok ? parsed.value : url;
};

/** Keeps the first item of each URL, in order. */
const withoutDuplicates = <T extends { readonly url: string }>(items: readonly T[]): T[] =>
  items.filter((item, index) => items.findIndex((other) => other.url === item.url) === index);

/**
 * Validates the full evidence list sent for one answer. Only URLs that the answer does
 * not have yet are checked against the sources; any rejection fails the whole list.
 */
export const resolveAnswerEvidence = async (
  input: EvidencePeriod & {
    readonly subjectAccountId: string;
    readonly requested: unknown;
    readonly saved: readonly Evidence[];
  },
  dependencies: {
    readonly sources: readonly EvidenceSource[];
    readonly filterByPeriod: FilterEvidenceByPeriod;
  },
): Promise<Result<ResolvedAnswerEvidence>> => {
  const { requested } = input;
  if (!Array.isArray(requested) || !requested.every(isEvidenceInput)) {
    return err('VALIDATION_ERROR', 'Evidence must be a list of links');
  }

  const parsed: EvidenceInput[] = [];
  const links: SentLink[] = [];
  let invalidLink: ResultError | undefined;
  for (const item of requested) {
    const url = parseEvidenceUrl(item.url);
    links.push({ sent: item.url, url: url.ok ? url.value : undefined });
    if (url.ok) parsed.push({ url: url.value, suggestedByRovo: item.suggestedByRovo });
    else invalidLink = url;
  }
  const unique = withoutDuplicates(parsed);
  if (unique.length > MAX_EVIDENCE_PER_ANSWER) {
    return err('VALIDATION_ERROR', `Attach ${MAX_EVIDENCE_PER_ANSWER} items or fewer`);
  }

  const savedByUrl = new Map(input.saved.map((item) => [normalise(item.url), item]));
  if (unique.filter((item) => !savedByUrl.has(item.url)).length > MAX_NEW_URLS_PER_SAVE) {
    return err('VALIDATION_ERROR', `Add ${MAX_NEW_URLS_PER_SAVE} new links or fewer at a time`);
  }

  const check = async (item: EvidenceInput): Promise<Result<AnswerEvidence>> => {
    const existing = savedByUrl.get(item.url);
    if (existing) return ok(existing);
    const result = await resolveEvidence(
      {
        url: item.url,
        suggestedByRovo: item.suggestedByRovo,
        periodFrom: input.periodFrom,
        periodTo: input.periodTo,
        subjectAccountId: input.subjectAccountId,
      },
      dependencies,
    );
    if (!result.ok) return result;
    // The source's URL may be one the answer already has: that row stays.
    return ok(savedByUrl.get(result.value.url) ?? result.value);
  };
  const results = await Promise.all(
    unique.map(async (item) => ({ url: item.url, result: await check(item) })),
  );

  const resolved: AnswerEvidence[] = [];
  const savedUrlByUrl = new Map<string, string>();
  const refused = new Set<string>();
  let refusal: ResultError | undefined;
  let failure: ResultError | undefined;
  results.forEach(({ url, result }) => {
    if (result.ok) {
      resolved.push(result.value);
      savedUrlByUrl.set(url, result.value.url);
    } else if (result.error.code === 'VALIDATION_ERROR') {
      refused.add(url);
      refusal ??= result;
    } else {
      failure ??= result;
    }
  });

  // Every refused link is reported at once; other failures cannot be blamed on a link.
  const rejected = invalidLink ?? refusal;
  if (rejected) {
    return rejection(
      rejected.error,
      links,
      (link) => link.url === undefined || refused.has(link.url),
    );
  }
  if (failure) return failure;

  const renamed = new Map<string, string>();
  for (const { sent, url } of links) {
    const saved = url === undefined ? undefined : savedUrlByUrl.get(url);
    if (saved !== undefined && saved !== sent) renamed.set(sent, saved);
  }
  return ok({
    // Two different links can point to the same item.
    evidence: withoutDuplicates(resolved),
    renamed: [...renamed].map(([requested, saved]) => ({ requested, saved })),
  });
};
