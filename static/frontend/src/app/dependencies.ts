import { forgeBridgeFairviewApi } from '../adapters/forgeBridgeFairviewApi';
import type { FairviewApi } from '../ports/FairviewApi';

/** Frontend composition root: components receive ports, never adapters directly. */
export const dependencies: Readonly<{ api: FairviewApi }> = {
  api: forgeBridgeFairviewApi,
};
