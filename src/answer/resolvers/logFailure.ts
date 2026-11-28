import { logError } from '../../shared/logError';
import type { Result } from '../../shared/types';

export const logFailure = (resolverName: string, error: unknown): void => {
  logError(`${resolverName} failed`, error);
};

export const logRejection = <T>(resolverName: string, result: Result<T>): Result<T> => {
  if (!result.ok) {
    console.error(`${resolverName} rejected`, result.error.code, result.error.message);
  }
  return result;
};
