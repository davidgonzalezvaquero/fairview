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

/**
 * Both lead back to the reviewer (D-12). A reviewer's own screens do need `assignmentId`,
 * so only payloads about other people's answers reject them.
 */
const FORBIDDEN_PEER_PAYLOAD_KEYS = new Set([...FORBIDDEN_AUTHOR_KEYS, 'assignmentId', 'answerId']);

const findForbiddenKey = (
  value: unknown,
  path: string,
  keys: ReadonlySet<string>,
): string | undefined => {
  if (Array.isArray(value)) {
    for (const [index, item] of value.entries()) {
      const found = findForbiddenKey(item, `${path}[${index}]`, keys);
      if (found) {
        return found;
      }
    }
    return undefined;
  }
  if (value !== null && typeof value === 'object') {
    for (const [key, nested] of Object.entries(value)) {
      if (keys.has(key)) {
        return `${path}.${key}`;
      }
      const found = findForbiddenKey(nested, `${path}.${key}`, keys);
      if (found) {
        return found;
      }
    }
  }
  return undefined;
};

/** Returns the path of the first leaked author field, or undefined when safe. */
export const findPeerAuthorLeak = (payload: unknown): string | undefined =>
  findForbiddenKey(payload, 'payload', FORBIDDEN_AUTHOR_KEYS);

/** Use before returning any peer-answer DTO from a resolver. */
export const assertNoPeerAuthorLeak = (payload: unknown): void => {
  const leak = findForbiddenKey(payload, 'payload', FORBIDDEN_PEER_PAYLOAD_KEYS);
  if (leak) {
    throw new Error(`D-03: peer answer payload leaks its author at ${leak}`);
  }
};
