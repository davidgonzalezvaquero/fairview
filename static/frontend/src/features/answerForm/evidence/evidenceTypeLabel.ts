import type { EvidenceCandidateView } from '@shared/types';

/** Card caption of wireframe 07. `externalId` is the issue key or the PR id. */
export const evidenceTypeLabel = ({ type, externalId }: EvidenceCandidateView): string => {
  switch (type) {
    case 'JIRA':
      return externalId ? `Jira · ${externalId}` : 'Jira';
    case 'CONFLUENCE':
      return 'Confluence page';
    case 'BITBUCKET':
      return externalId ? `Bitbucket · PR #${externalId}` : 'Bitbucket';
    case 'GOAL':
      return 'Goal';
    case 'LINK':
      return 'Link';
  }
};
