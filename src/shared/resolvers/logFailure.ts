import { logError } from '../logError';
import type { Result } from '../types';

/** Logs an unexpected failure through the sanitised `logError` (D-03). */
export const logFailure = (resolverName: string, error: unknown): void => {
  logError(`${resolverName} failed`, error);
};

/** Logs a business rejection (code and message only) and returns the result untouched. */
export const logRejection = <T>(resolverName: string, result: Result<T>): Result<T> => {
  if (!result.ok) {
    console.error(`${resolverName} rejected`, result.error.code, result.error.message);
  }
  return result;
};
