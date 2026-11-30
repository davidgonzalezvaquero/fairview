import { createHash } from 'node:crypto';
import type { PersonKeyProvider } from '../domain/ports';

const KEY_LENGTH = 32;

export const sha256PersonKeyProvider: PersonKeyProvider = {
  keyFor: (reviewId, accountId) =>
    createHash('sha256').update(`${reviewId}:${accountId}`).digest('hex').slice(0, KEY_LENGTH),
};
