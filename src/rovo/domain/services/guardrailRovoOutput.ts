import type { Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';

const rejected = (): Result<readonly string[]> => err('VALIDATION_ERROR', 'Rovo output rejected');

const parseJson = (raw: unknown): unknown => {
  if (typeof raw !== 'string') return raw;
  try {
    return JSON.parse(raw) as unknown;
  } catch {
    return undefined;
  }
};

/**
 * The LLM output is untrusted. Only `{ refs: string[] }` with known, unique references passes,
 * so no rating, ranking, person or filtered-out item can get through. Empty is rejected too:
 * the caller falls back.
 */
export const guardrailRovoOutput = (
  raw: unknown,
  allowedRefs: readonly string[],
  maxItems: number,
): Result<readonly string[]> => {
  const value = parseJson(raw);
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return rejected();
  if (Object.keys(value).join() !== 'refs' || !('refs' in value)) return rejected();
  const { refs } = value;
  if (!Array.isArray(refs) || refs.length === 0 || refs.length > maxItems) return rejected();

  const allowed = new Set(allowedRefs);
  const known = refs.filter((ref): ref is string => typeof ref === 'string' && allowed.has(ref));
  if (known.length !== refs.length || new Set(known).size !== known.length) return rejected();
  return ok(known);
};
