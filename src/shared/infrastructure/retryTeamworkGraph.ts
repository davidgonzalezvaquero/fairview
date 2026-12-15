/**
 * Teamwork Graph intermittently answers `User is not permitted to query this organization`
 * to a query that succeeds seconds later (seen on david-dev, contracts/spike-d16.md).
 * That answer is retried, and so are 502/503/504 errors: `atlassianTeamMembers` has answered
 * `DataFetchingException` 503 to some of 10 parallel reads (docs/PENDING.md).
 */
const TRANSIENT_ERROR = /not permitted to query this organization/i;
/** About 7.6 s in total: 2.6 s was not enough on david-dev. Resolvers have 25 s. */
const DELAYS_MS: readonly number[] = [200, 400, 800, 1200, 2000, 3000];

interface JsonResponse {
  json(): Promise<unknown>;
}

/** Teamwork Graph refused a query it usually accepts moments later. */
export const isTransient = (body: unknown): boolean => {
  const errors = (body as { errors?: unknown } | null)?.errors;
  return (
    Array.isArray(errors) &&
    errors.some((error) => TRANSIENT_ERROR.test(String((error as { message?: unknown })?.message)))
  );
};

const UNAVAILABLE_STATUS: readonly unknown[] = [502, 503, 504];

/** Teamwork Graph could not reach a backing service: the same read usually works on retry. */
const isUnavailable = (body: unknown): boolean => {
  const errors = (body as { errors?: unknown } | null)?.errors;
  return (
    Array.isArray(errors) &&
    errors.some((error) =>
      UNAVAILABLE_STATUS.includes(
        (error as { extensions?: { statusCode?: unknown } } | null)?.extensions?.statusCode,
      ),
    )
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
    if (attempt >= delaysMs.length || !(isTransient(body) || isUnavailable(body)))
      return { response, body };
    await new Promise((resolve) => setTimeout(resolve, delaysMs[attempt]));
  }
};
