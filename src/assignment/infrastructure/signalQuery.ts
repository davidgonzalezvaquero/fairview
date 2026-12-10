/** Shared limits and guards of the collaboration signal adapters (.claude/plans/contracts/spike-d10.md). */
export interface Period {
  readonly from: string;
  /** Last day of the period. */
  readonly to: string;
  /** First day after the period, so `periodTo` is fully included. */
  readonly toExclusive: string;
}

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

const DAY_MS = 86_400_000;
const DATE_PREFIX = /^\d{4}-\d{2}-\d{2}/;
const ACCOUNT_ID = /^[A-Za-z0-9:_-]+$/;

const toDay = (value: string): string => {
  const day = DATE_PREFIX.exec(value)?.[0];
  if (!day) throw new Error('Invalid review period date');
  return day;
};

export const toPeriod = (periodFrom: string, periodTo: string): Period => {
  const to = toDay(periodTo);
  const next = new Date(Date.parse(`${to}T00:00:00Z`) + DAY_MS);
  return { from: toDay(periodFrom), to, toExclusive: next.toISOString().slice(0, 10) };
};

/** accountIds are inlined into CQL strings, so anything unexpected is rejected. */
export const assertAccountId = (accountId: string): string => {
  if (!ACCOUNT_ID.test(accountId)) {
    throw Object.assign(new Error('Invalid account identifier'), { code: 'INVALID_ACCOUNT_ID' });
  }
  return accountId;
};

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
