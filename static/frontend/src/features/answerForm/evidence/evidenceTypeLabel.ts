import type { EvidenceCandidateView } from '@shared/types';

/** Types with their own icon (Improvements v2 §07); the rest are shown without one. */
export type EvidenceIconKind = 'jira' | 'confluence' | 'loom';

export interface EvidenceTypeLabel {
  readonly text: string;
  readonly icon?: EvidenceIconKind;
}

/** A Loom video found in the graph is `LOOM`; one pasted by hand that is not in it arrives as `LINK`. */
const isLoomUrl = (url: string): boolean => {
  try {
    const { hostname } = new URL(url);
    return hostname === 'loom.com' || hostname.endsWith('.loom.com');
  } catch {
    return false;
  }
};

/** Card caption of wireframe 07. `externalId` is the issue key or the PR id. */
export const evidenceTypeLabel = ({
  type,
  externalId,
  url,
}: EvidenceCandidateView): EvidenceTypeLabel => {
  switch (type) {
    case 'JIRA':
      return {
        text: externalId ? `Jira work item · ${externalId}` : 'Jira work item',
        icon: 'jira',
      };
    case 'CONFLUENCE':
      return { text: 'Confluence page', icon: 'confluence' };
    case 'BITBUCKET':
      return { text: externalId ? `Bitbucket · PR #${externalId}` : 'Bitbucket' };
    case 'GOAL':
      return { text: 'Goal' };
    case 'LOOM':
      return { text: 'Loom video', icon: 'loom' };
    case 'LINK':
      return isLoomUrl(url) ? { text: 'Loom video', icon: 'loom' } : { text: 'Link' };
  }
};
