/**
 * Safe codes for Teamwork Graph failures. `logError` keeps an error's `code` and never its message,
 * which can carry queries or accountIds (D-03). A code only holds the field, the error type and
 * the status, e.g. `TWG_atlassianUserGoalsAndProjects_RATE_LIMIT_EXCEEDED`.
 */
interface GraphErrorShape {
  readonly path?: readonly unknown[];
  readonly extensions?: {
    readonly errorType?: unknown;
    readonly classification?: unknown;
    readonly statusCode?: unknown;
  };
}

const token = (value: unknown): string | undefined =>
  (typeof value === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(value)) || typeof value === 'number'
    ? String(value)
    : undefined;

const toCode = (parts: readonly (string | undefined)[]): string => {
  const kept = parts.filter((part): part is string => part !== undefined);
  return kept.length > 0 ? `TWG_${kept.join('_')}`.slice(0, 64) : 'TWG_ERROR';
};

/** Field, error type and status of the first GraphQL error; `field` when the error has no `path`. */
export const graphErrorCode = (errors: readonly unknown[], field: string): string => {
  const first = errors[0] as GraphErrorShape | undefined;
  const extensions = first?.extensions;
  return toCode([
    token(first?.path?.[0]) ?? token(field),
    token(extensions?.errorType ?? extensions?.classification),
    token(extensions?.statusCode),
  ]);
};

/** An HTTP status that is not ok, e.g. `TWG_atlassianUserWorkQuery_HTTP_429`. */
export const graphStatusCode = (field: string, status: number): string =>
  toCode([token(field), 'HTTP', token(status)]);

/** An Error with a safe code and a generic message. */
export const graphFailure = (message: string, code: string): Error =>
  Object.assign(new Error(message), { code });
