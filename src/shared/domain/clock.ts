import type { IsoDateTime } from '../types';

/** Source of the current time, injected so use cases stay deterministic under test. */
export interface Clock {
  now(): IsoDateTime;
}
