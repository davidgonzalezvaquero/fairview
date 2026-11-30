import type { CollaborationSignal } from '../entities';

type SignalCount = Exclude<keyof CollaborationSignal, 'accountId'>;

/** Reason texts confirmed by product, in display order: singular, then plural. */
const REASON_TEXTS: readonly (readonly [SignalCount, string, string])[] = [
  ['workItemsShared', 'shared work item', 'shared work items'],
  ['commentsCrossed', 'comment', 'comments'],
  ['pagesCoedited', 'co-edited page', 'co-edited pages'],
  ['goalsShared', 'shared goal', 'shared goals'],
];

/** Readable assignment reason. Signals with value 0 are omitted. */
export const describeCollaboration = (signal: CollaborationSignal): string =>
  REASON_TEXTS.filter(([count]) => signal[count] > 0)
    .map(([count, one, many]) => `${signal[count]} ${signal[count] === 1 ? one : many}`)
    .join(' · ');
