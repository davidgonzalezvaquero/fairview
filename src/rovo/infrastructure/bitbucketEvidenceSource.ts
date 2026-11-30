import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import { compactDates, found, isSameUrl, parseWebUrl, selectCandidates } from './candidates';
import {
  isUser,
  listNodes,
  toUserAri,
  type GraphUserRef,
} from '../../shared/infrastructure/teamworkGraph';

const BITBUCKET_HOST = 'bitbucket.org';

// TODO(D-08): unverified on the site (no pull requests there). The provider name and
// whether author/reviewers resolve to AtlassianUser need a real PR; if they do not,
// the list is empty. See docs/DECISIONS.md.
const PULL_REQUESTS_QUERY = `
query Fairview_ListUserPullRequests($userId: ID!, $after: String) {
  atlassianUserPullRequests(userId: $userId, first: 25, after: $after) {
    edges {
      node {
        ... on ExternalPullRequest {
          title url createdAt lastUpdatedAt
          provider { name }
          author { ... on AtlassianUser { id } }
          reviewers { user { ... on AtlassianUser { id } } }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface PullRequestNode {
  readonly title?: string | null;
  readonly url?: string | null;
  readonly createdAt?: string | null;
  readonly lastUpdatedAt?: string | null;
  readonly provider?: { readonly name?: string | null } | null;
  readonly author?: GraphUserRef | null;
  readonly reviewers?: readonly ({ readonly user?: GraphUserRef | null } | null)[] | null;
}

const isBitbucket = (node: PullRequestNode): boolean =>
  /bitbucket/i.test(node.provider?.name ?? '') ||
  parseWebUrl(node.url ?? '')?.host === BITBUCKET_HOST;

const involves = (node: PullRequestNode, accountId: string): boolean =>
  isUser(node.author, accountId) ||
  (node.reviewers ?? []).some((reviewer) => isUser(reviewer?.user, accountId));

/** The UI shows `PR #<externalId>`, so the id is the number in the pull request URL. */
const toCandidate = (node: PullRequestNode): readonly EvidenceCandidate[] => {
  const number = /\/pull-requests\/(\d+)/.exec(node.url ?? '')?.[1];
  return number && node.title && node.url
    ? [
        {
          type: 'BITBUCKET',
          externalId: number,
          title: node.title,
          url: node.url,
          activityDates: compactDates(node.createdAt, node.lastUpdatedAt),
        },
      ]
    : [];
};

const listPullRequests = async (accountId: string): Promise<readonly EvidenceCandidate[]> => {
  const nodes = await listNodes<PullRequestNode>(
    PULL_REQUESTS_QUERY,
    { userId: toUserAri(accountId) },
    'atlassianUserPullRequests',
  );
  return nodes
    .filter((node) => isBitbucket(node) && involves(node, accountId))
    .flatMap(toCandidate);
};

export const bitbucketEvidenceSource: EvidenceSource = {
  type: 'BITBUCKET',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    return selectCandidates(await listPullRequests(query.subjectAccountId), query);
  },

  async findByUrl(url: string, query: EvidenceSearchQuery): Promise<EvidenceLookup> {
    if (parseWebUrl(url)?.host !== BITBUCKET_HOST) return { kind: 'NOT_RECOGNISED' };
    const items = await listPullRequests(query.subjectAccountId);
    const match = items.find((item) => isSameUrl(item.url, url));
    return match ? found(match) : { kind: 'NOT_RECOGNISED' };
  },
};
