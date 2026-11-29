import type { EvidenceCandidateView, EvidenceSuggestionView } from '@shared/types';
import type { UrlRenames } from '../use-cases/sendAnswer';
import type { SelectedEvidence } from './types';

const urlsOf = (item: SelectedEvidence): readonly string[] => [
  item.url,
  ...(item.previousUrls ?? []),
];

export const sharesUrl = (a: SelectedEvidence, b: SelectedEvidence): boolean =>
  urlsOf(a).some((url) => urlsOf(b).includes(url));

/** A Bitbucket `externalId` is only the PR number, repeated across repositories: match by URL. */
const sameExternalItem = (a: EvidenceCandidateView, b: EvidenceCandidateView): boolean =>
  a.type !== 'BITBUCKET' &&
  a.externalId !== undefined &&
  a.externalId === b.externalId &&
  a.type === b.type;

/** Stays the same when the item's URL is renamed, so the row keeps focus. */
export const rowKey = (item: SelectedEvidence): string => item.previousUrls?.[0] ?? item.url;

/** Applies the saved URLs; items that end up with the same one are merged. */
export const renameEvidence = (
  evidence: readonly SelectedEvidence[],
  renames: UrlRenames,
): readonly SelectedEvidence[] => {
  const savedAs = new Map(renames.map(({ requested, saved }) => [requested, saved]));
  const byUrl = new Map<string, SelectedEvidence>();
  evidence.forEach((item) => {
    const url = savedAs.get(item.url) ?? item.url;
    const merged = byUrl.get(url);
    const urls = [...(merged ? urlsOf(merged) : []), ...urlsOf(item)];
    const previousUrls = [...new Set(urls)].filter((old) => old !== url);
    byUrl.set(url, {
      ...(merged ?? item),
      url,
      ...(previousUrls.length > 0 ? { previousUrls } : {}),
    });
  });
  return [...byUrl.values()];
};

/**
 * Suggestions first, then saved or pasted items. A suggestion of an item that is already
 * attached is shown as that item, in one row.
 */
export const buildRows = (
  suggestions: readonly EvidenceSuggestionView[],
  extras: readonly SelectedEvidence[],
  selected: readonly SelectedEvidence[],
): readonly SelectedEvidence[] => {
  const known = [...selected, ...extras];
  const suggested = suggestions.map((item) => ({ ...item, suggestedByRovo: true }));
  const rows: SelectedEvidence[] = [];
  [...suggested, ...extras, ...selected].forEach((item) => {
    const row =
      known.find((other) => sharesUrl(other, item)) ??
      known.find((other) => sameExternalItem(other, item)) ??
      item;
    if (!rows.some((other) => sharesUrl(other, row))) rows.push(row);
  });
  return rows;
};
