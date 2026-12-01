import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import { compactDates, found, parseWebUrl, selectCandidates } from './candidates';
import { listNodes, toUserAri } from '../../shared/infrastructure/teamworkGraph';

// The work query also returns issues and comments; only pages match the fragment.
const PAGES_QUERY = `
query Fairview_ListWorkPages($userId: ID!, $after: String) {
  atlassianUserWorkQuery(userId: $userId, first: 25, after: $after) {
    edges { node { ... on ConfluencePage { id pageId title webUrl createdAt lastUpdatedAt } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface PageNode {
  readonly id?: string | null;
  readonly pageId?: string | null;
  readonly title?: string | null;
  readonly webUrl?: string | null;
  readonly createdAt?: string | null;
  readonly lastUpdatedAt?: string | null;
}

const toCandidate = (node: PageNode): readonly EvidenceCandidate[] => {
  // The numeric page id, whatever shape the graph id has.
  const pageId = node.pageId || /(\d+)$/.exec(node.id ?? '')?.[1];
  return pageId && node.title && node.webUrl
    ? [
        {
          type: 'CONFLUENCE',
          externalId: pageId,
          title: node.title,
          url: node.webUrl,
          activityDates: compactDates(node.createdAt, node.lastUpdatedAt),
        },
      ]
    : [];
};

const pageIdOf = (url: URL): string | undefined => {
  const fromPath = /\/pages\/(?:edit-v2\/)?(\d+)(?:\/|$)/.exec(url.pathname)?.[1];
  const fromQuery = url.searchParams.get('pageId');
  return fromPath ?? (fromQuery && /^\d+$/.test(fromQuery) ? fromQuery : undefined);
};

const listPages = async (subjectAccountId: string): Promise<readonly EvidenceCandidate[]> => {
  const userId = toUserAri(subjectAccountId);
  const nodes = await listNodes<PageNode>(PAGES_QUERY, { userId }, 'atlassianUserWorkQuery');
  return nodes.flatMap(toCandidate);
};

export const confluenceEvidenceSource: EvidenceSource = {
  type: 'CONFLUENCE',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    return selectCandidates(await listPages(query.subjectAccountId), query);
  },

  /**
   * Only used to verify a suggested page, against the same graph list it came from. Pasted
   * Confluence links are not checked (D-08).
   */
  async findByUrl(value: string, query: EvidenceSearchQuery): Promise<EvidenceLookup> {
    const url = parseWebUrl(value);
    if (!url || !/^\/wiki\//.test(url.pathname)) return { kind: 'NOT_RECOGNISED' };
    const pageId = pageIdOf(url);
    const page = (await listPages(query.subjectAccountId)).find(
      (candidate) =>
        parseWebUrl(candidate.url)?.host === url.host &&
        (candidate.externalId === pageId || parseWebUrl(candidate.url)?.href === url.href),
    );
    return page ? found(page) : { kind: 'NOT_RECOGNISED' };
  },
};
