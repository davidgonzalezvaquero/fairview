/**
 * Payloads and queue events are untrusted. Only the named string fields are read and blank
 * ones count as absent. `undefined` means the payload is invalid.
 */
export const parsePayload = <Required extends string, Optional extends string = never>(
  payload: unknown,
  required: readonly Required[],
  optional: readonly Optional[] = [],
): (Record<Required, string> & Partial<Record<Optional, string>>) | undefined => {
  if (typeof payload !== 'object' || payload === null) return undefined;
  const source = payload as Readonly<Record<string, unknown>>;
  const fields: Record<string, string> = {};
  for (const name of [...required, ...optional]) {
    const value = source[name];
    if (value !== undefined && value !== null && typeof value !== 'string') return undefined;
    if (typeof value === 'string' && value.trim()) fields[name] = value;
  }
  if (!required.every((name) => name in fields)) return undefined;
  return fields as Record<Required, string> & Partial<Record<Optional, string>>;
};
