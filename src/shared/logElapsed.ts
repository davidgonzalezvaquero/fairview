/**
 * Logs how long a phase took, so a slow call can be measured on `david-dev` (D-07 point 15).
 * Only a phase name and milliseconds: never an id, a name or a count of people (D-03).
 */
export const logElapsed = (label: string, startedAt: number): void => {
  // eslint-disable-next-line no-console -- measuring on david-dev needs plain log lines
  console.log(`${label} ms=${Date.now() - startedAt}`);
};
