/**
 * Logs a failed backend or bridge call in the browser console. Only the error name is kept:
 * the raw error can carry response bodies, so it never reaches the log (same rule as the
 * backend `logError`).
 */
export const logClientError = (context: string, cause: unknown): void => {
  console.error(context, cause instanceof Error ? cause.name : 'UnknownError');
};
