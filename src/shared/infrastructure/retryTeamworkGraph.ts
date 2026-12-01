/**
 * Teamwork Graph intermittently answers `User is not permitted to query this organization`
 * to a query that succeeds seconds later (seen on david-dev, contracts/spike-d16.md).
 * Only that answer is retried.
 */
const TRANSIENT_ERROR = /not permitted to query this organization/i;
/** About 7.6 s in total: 2.6 s was not enough on david-dev. Resolvers have 25 s. */
const DELAYS_MS: readonly number[] = [200, 400, 800, 1200, 2000, 3000];

interface JsonResponse {
  json(): Promise<unknown>;
}

export const isTransient =(body: unknown): boolean => {
  const errors = (body as { errors?: unknown } | null)?.errors;
  return (
    Array.isArray(errors) &&
    errors.some((error) => TRANSIENT_ERROR.test(String((error as { message?: unknown })?.message)))
  );
};

/** A body that is not JSON comes back as `{}`, so callers report it as missing data. */
export const sendWithRetry = async <R extends JsonResponse, B>(
  send: () => Promise<R>,
  delaysMs: readonly number[] = DELAYS_MS,
): Promise<{ readonly response: R; readonly body: B }> => {
  for (let attempt = 0; ; attempt += 1) {
    const response = await send();
    const body = (await response.json().catch(() => ({}))) as B;
    if (attempt >= delaysMs.length || !isTransient(body)) return { response, body };
    await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
  }
};
