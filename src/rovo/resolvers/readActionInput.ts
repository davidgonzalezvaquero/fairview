/**
 * Action inputs come from the agent and are untrusted. Only the declared strings are read;
 * anything else counts as absent, which leads to the list of choices.
 */
export const readActionInput = (payload: unknown, name: string): string | undefined => {
  if (typeof payload !== 'object' || payload === null) return undefined;
  const value = (payload as Readonly<Record<string, unknown>>)[name];
  return typeof value === 'string' ? value.trim() || undefined : undefined;
};
