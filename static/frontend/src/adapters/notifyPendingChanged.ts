import { events } from '@forge/bridge';
import type { PendingChangedEvent, Result } from '@shared/types';
import { logClientError } from '../utils/logClientError';

const PENDING_CHANGED: PendingChangedEvent = 'fairview:pending-changed';

/** After a successful change, tell the native menu to fetch the Pending reviews number again. */
export const notifyPendingChanged = async <T>(result: Result<T>): Promise<Result<T>> => {
  if (result.ok) {
    // The menu is a convenience: a failed emit must not turn a saved change into an error.
    await events.emit(PENDING_CHANGED).catch((error: unknown) => {
      logClientError('Pending reviews number not refreshed', error);
    });
  }
  return result;
};
