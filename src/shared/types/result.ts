/** NOT_READY: the database is still being set up (first use after install or upgrade); retry. */
export type ResultErrorCode =
  'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND' | 'NOT_READY' | 'INTERNAL_ERROR';

export interface ResultOk<T> {
  readonly ok: true;
  readonly value: T;
}

export interface ResultError {
  readonly ok: false;
  readonly error: {
    readonly code: ResultErrorCode;
    readonly message: string;
    /** Evidence links the backend refused, exactly as the client sent them. */
    readonly rejectedUrls?: readonly string[];
  };
}

export type Result<T> = ResultOk<T> | ResultError;
