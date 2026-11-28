import type { CollaborationSignal } from '../entities';

type SignalCount = Exclude<keyof CollaborationSignal, 'accountId'>;

/** Reason texts confirmed by product, in display order. */
const REASON_TEXTS: readonly (readonly [SignalCount, string])[] = [
  ['workItemsShared', 'shared work items'],
  ['commentsCrossed', 'comments'],
  ['pagesCoedited', 'co-edited pages'],
  ['goalsShared', 'shared goals'],
];

/** Readable assignment reason. Signals with value 0 are omitted. */
export const describeCollaboration = (signal: CollaborationSignal): string =>
  REASON_TEXTS.filter(([count]) => signal[count] > 0)
    .map(([count, text]) => `${signal[count]} ${text}`)
    .join(' · ');
