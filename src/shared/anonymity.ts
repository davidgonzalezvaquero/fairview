/**
 * D-03: absolute anonymity for peer answers.
 *
 * No API response, log line, export or screen may reveal who wrote a peer review.
 * Peer answers are identified only by stable labels generated in the backend.
 * This guard is deliberately strict so future slices cannot accidentally add an
 * author identifier to a peer payload.
 */

const FORBIDDEN_AUTHOR_KEYS = new Set([
  'accountId',
  'reviewerId',
  'authorAccountId',
  'author',
  'createdBy',
  'peerAuthor',
  'peerAuthorAccountId',
]);

const findForbiddenKey = (value: unknown, path: string): string | undefined => {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = findForbiddenKey(item, `${path}[${index}]`);
      if (found) {
        return found;
      }
    }
    return undefined;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (FORBIDDEN_AUTHOR_KEYS.has(key)) {
        return `${path}.${key}`;
      }
      const found = findForbiddenKey(nested, `${path}.${key}`);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

/** Returns the path of the first leaked author field, or undefined when safe. */
export const findPeerAuthorLeak = (payload: unknown): string | undefined =>
  findForbiddenKey(payload, 'payload');

/** Use before returning any peer-answer DTO from a resolver. */
export const assertNoPeerAuthorLeak = (payload: unknown): void => {
  const leak = findPeerAuthorLeak(payload);
  if (leak) {
    throw new Error(`D-03: peer answer payload leaks its author at ${leak}`);
  }
};
