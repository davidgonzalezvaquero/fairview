import { createHash } from 'node:crypto';
import type { PersonKeyProvider } from '../domain/ports';

/** Hex characters kept from the digest. */
const KEY_LENGTH = 32;

/**
 * Opaque, stable key for a person within one review. The UI sends it back instead of an
 * account id, so Insights never expose identifiers (D-03).
 */
export const sha256PersonKeyProvider: PersonKeyProvider = {
  keyFor: (reviewId, accountId) =>
    createHash('sha256').update(`${reviewId}:${accountId}`).digest('hex').slice(0, KEY_LENGTH),
};
