import { route } from '@forge/api';
import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import { compactDates, found, parseWebUrl, selectCandidates } from './candidates';
import { loadSiteUrl, readSiteJson } from './siteRequest';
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

interface RestPage {
  readonly id?: string;
  readonly title?: string;
  readonly createdAt?: string;
  readonly version?: { readonly createdAt?: string };
  readonly _links?: { readonly webui?: string };
}

const toCandidate = (node: PageNode): readonly EvidenceCandidate[] => {
  // The same numeric id the REST lookup returns, whatever shape the graph id has.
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

export const confluenceEvidenceSource: EvidenceSource = {
  type: 'CONFLUENCE',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    const userId = toUserAri(query.subjectAccountId);
    const nodes = await listNodes<PageNode>(PAGES_QUERY, { userId }, 'atlassianUserWorkQuery');
    return selectCandidates(nodes.flatMap(toCandidate), query);
  },

  async findByUrl(value: string): Promise<EvidenceLookup> {
    const url = parseWebUrl(value);
    if (!url || !/^\/wiki(\/|$)/.test(url.pathname)) return { kind: 'NOT_RECOGNISED' };
    const site = await loadSiteUrl();
    if (url.host !== site.host) return { kind: 'NOT_RECOGNISED' };
    const pageId = pageIdOf(url);
    if (!pageId) return { kind: 'UNVERIFIABLE' };

    const page = await readSiteJson<RestPage>('confluence', route`/wiki/api/v2/pages/${pageId}`);
    const activityDates = compactDates(page?.createdAt, page?.version?.createdAt);
    if (!page?.id || !page.title || activityDates.length === 0) return { kind: 'UNVERIFIABLE' };
    const path = page._links?.webui ?? `/pages/viewpage.action?pageId=${pageId}`;
    return found({
      type: 'CONFLUENCE',
      externalId: page.id,
      title: page.title,
      url: `${site.origin}/wiki${path}`,
      activityDates,
    });
  },
};
