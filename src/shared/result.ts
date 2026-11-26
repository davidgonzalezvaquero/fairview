import type { Result, ResultErrorCode } from './types';

export const ok = <T>(value: T): Result<T> => ({ ok: true, value });

export const err = <T>(code: ResultErrorCode, message: string): Result<T> => ({
  ok: false,
  error: { code, message },
});
