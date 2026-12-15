const SAFE_TOKEN = /^[A-Za-z_][A-Za-z0-9_.-]{0,63}$/;

const safeToken = (value: unknown): string | undefined =>
  typeof value === 'string' && SAFE_TOKEN.test(value) ? value : undefined;

/**
 * Logs only the error name and code. Messages, stacks and payloads of raw adapter
 * errors can carry accountIds, so they never reach the logs (D-03).
 */
export const logError = (label: string, error: unknown): void => {
  const name = error instanceof Error ? safeToken(error.name) : undefined;
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? safeToken(error.code)
      : undefined;
  console.error(label, [name ?? 'UnknownError', code].filter(Boolean).join(' '));
};
