import type { EvidenceCandidateView, EvidenceSuggestionView } from '@shared/types';
import type { UrlRenames } from '../use-cases/sendAnswer';
import type { SelectedEvidence } from './types';

const urlsOf = (item: SelectedEvidence): readonly string[] => [
  item.url,
  ...(item.previousUrls ?? []),
];

/** The video id of a Loom share link; tracking parameters and the `www` host do not matter. */
export const loomVideoId = (value: string): string | undefined => {
  try {
    const { hostname, pathname } = new URL(value);
    if (hostname !== 'loom.com' && !hostname.endsWith('.loom.com')) return undefined;
    return /^\/share\/([^/]+)\/?$/.exec(pathname)?.[1];
  } catch {
    return undefined;
  }
};

const videoIdsOf = (item: SelectedEvidence): readonly string[] =>
  urlsOf(item).flatMap((url) => loomVideoId(url) ?? []);

/** Same URL, or two links to the same Loom video (a pasted one may carry `?sid=`). */
export const sharesUrl = (a: SelectedEvidence, b: SelectedEvidence): boolean =>
  urlsOf(a).some((url) => urlsOf(b).includes(url)) ||
  videoIdsOf(a).some((id) => videoIdsOf(b).includes(id));

/**
 * The listed item a pasted `LINK` duplicates (a Loom video already found in the graph), so the
 * reviewer ticks that item, typed `LOOM`, instead of adding a second row.
 */
export const findSourcedTwin = (
  pasted: SelectedEvidence,
  rows: readonly SelectedEvidence[],
): SelectedEvidence | undefined =>
  pasted.type === 'LINK' && loomVideoId(pasted.url) !== undefined
    ? rows.find((row) => row.type !== 'LINK' && sharesUrl(row, pasted))
    : undefined;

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
 * Rows of a search: only the results, in the order the backend ranked them. A result that is
 * already attached shows as that attached item, so it appears ticked. Attached items that do
 * not match stay in the answer but are not listed.
 */
export const buildSearchRows = (
  results: readonly EvidenceSuggestionView[],
  selected: readonly SelectedEvidence[],
): readonly SelectedEvidence[] => {
  const rows: SelectedEvidence[] = [];
  results.forEach((result) => {
    const suggested = { ...result, suggestedByRovo: true };
    const row =
      selected.find((other) => sharesUrl(other, suggested)) ??
      selected.find((other) => sameExternalItem(other, suggested)) ??
      suggested;
    if (!rows.some((other) => sharesUrl(other, row))) rows.push(row);
  });
  return rows;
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
