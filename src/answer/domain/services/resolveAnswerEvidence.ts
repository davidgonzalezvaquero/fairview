import type { EvidenceInput, Result } from '../../../shared/types';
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
const MAX_NEW_URLS_PER_SAVE = 5;

/** A saved row that stays as it is (it has an id), or a newly verified one. */
export type AnswerEvidence = ResolvedEvidence & { readonly id?: string };

const isEvidenceInput = (value: unknown): value is EvidenceInput =>
  typeof value === 'object' &&
  value !== null &&
  'url' in value &&
  typeof value.url === 'string' &&
  'suggestedByRovo' in value &&
  typeof value.suggestedByRovo === 'boolean';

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
): Promise<Result<readonly AnswerEvidence[]>> => {
  const { requested } = input;
  if (!Array.isArray(requested) || !requested.every(isEvidenceInput)) {
    return err('VALIDATION_ERROR', 'Evidence must be a list of links');
  }

  const parsed: EvidenceInput[] = [];
  for (const item of requested) {
    const url = parseEvidenceUrl(item.url);
    if (!url.ok) return url;
    parsed.push({ url: url.value, suggestedByRovo: item.suggestedByRovo });
  }
  const unique = withoutDuplicates(parsed);
  if (unique.length > MAX_EVIDENCE_PER_ANSWER) {
    return err('VALIDATION_ERROR', `Attach ${MAX_EVIDENCE_PER_ANSWER} items or fewer`);
  }

  const savedByUrl = new Map(input.saved.map((item) => [normalise(item.url), item]));
  if (unique.filter((item) => !savedByUrl.has(item.url)).length > MAX_NEW_URLS_PER_SAVE) {
    return err('VALIDATION_ERROR', `Add ${MAX_NEW_URLS_PER_SAVE} new links or fewer at a time`);
  }

  const results = await Promise.all(
    unique.map(async (item): Promise<Result<AnswerEvidence>> => {
      const existing = savedByUrl.get(item.url);
      if (existing) return ok(existing);
      return resolveEvidence(
        {
          url: item.url,
          suggestedByRovo: item.suggestedByRovo,
          periodFrom: input.periodFrom,
          periodTo: input.periodTo,
          subjectAccountId: input.subjectAccountId,
        },
        dependencies,
      );
    }),
  );

  const resolved: AnswerEvidence[] = [];
  for (const result of results) {
    if (!result.ok) return result;
    resolved.push(result.value);
  }
  // Two different links can point to the same item.
  return ok(withoutDuplicates(resolved));
};
