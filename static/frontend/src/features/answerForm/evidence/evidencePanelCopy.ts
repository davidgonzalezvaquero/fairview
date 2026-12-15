import type { EvidenceCounts, SourcedEvidenceType } from '@shared/types';

/** `owner` comes from `formatOwner`: `Ana’s` or `your`. */
export const searchPlaceholder = (owner: string): string => `Search ${owner} work…`;

export const emptySearchMessage = (
  owner: string,
  text: string,
  type?: SourcedEvidenceType,
): string => {
  const typed = text.trim();
  const what = typed === '' && type !== undefined ? 'this filter' : `"${typed}"`;
  return `Nothing in ${owner} work matches ${what}. You can add a link.`;
};

export const searchCounter = (shown: number, total: number): string =>
  `Showing ${shown} of ${total}`;

const LABELS: Readonly<Record<SourcedEvidenceType, string>> = {
  JIRA: 'Jira',
  CONFLUENCE: 'Confluence',
  LOOM: 'Loom',
  BITBUCKET: 'PRs',
  GOAL: 'Goals',
};

const ORDER: readonly SourcedEvidenceType[] = ['JIRA', 'CONFLUENCE', 'LOOM', 'BITBUCKET', 'GOAL'];

export const filterLabel = (type: SourcedEvidenceType | undefined): string =>
  type === undefined ? 'All' : LABELS[type];

export interface FilterOption {
  readonly type: SourcedEvidenceType | undefined;
  readonly label: string;
  readonly count: number;
}

/** `All` first, then each type that has items, and the active one even when it has none. */
export const filterOptions = (
  counts: EvidenceCounts,
  active: SourcedEvidenceType | undefined,
): readonly FilterOption[] => {
  const count = (type: SourcedEvidenceType): number => counts[type] ?? 0;
  const all = ORDER.reduce((sum, type) => sum + count(type), 0);
  return [
    { type: undefined, label: 'All', count: all },
    ...ORDER.filter((type) => count(type) > 0 || type === active).map((type) => ({
      type,
      label: LABELS[type],
      count: count(type),
    })),
  ];
};
