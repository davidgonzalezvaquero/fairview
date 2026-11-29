export type ResultErrorCode = 'VALIDATION_ERROR' | 'FORBIDDEN' | 'NOT_FOUND' | 'INTERNAL_ERROR';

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
