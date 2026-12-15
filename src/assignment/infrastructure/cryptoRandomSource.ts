import { randomInt } from 'node:crypto';
import type { RandomSource } from '../domain/ports';

/** CSPRNG adapter. */
export const cryptoRandomSource: RandomSource = {
  nextInt: (maxExclusive) => randomInt(maxExclusive),
};
