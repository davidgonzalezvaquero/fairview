/** Shared limits and batching of the collaboration signal adapters (D-10). */
export const SIGNAL_LIMITS = {
  /** Users per snapshot. Users beyond the cap get no signals. */
  users: 30,
  /** Pages of 25 per user and list (assigned, reported). */
  workItemPages: 2,
  issuesWithComments: 40,
  /** Pages of 25. */
  commentPages: 4,
  /** Pages of 25 of the user's work, which mixes Confluence pages with other items. */
  pageActivityPages: 4,
  goalPages: 2,
  concurrency: 8,
} as const;

/** Runs `run` over the items in batches of `SIGNAL_LIMITS.concurrency`, keeping their order. */
export const mapWithLimit = async <T, R>(
  items: readonly T[],
  run: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += SIGNAL_LIMITS.concurrency) {
    const batch = items.slice(start, start + SIGNAL_LIMITS.concurrency);
    results.push(...(await Promise.all(batch.map(run))));
  }
  return results;
};
