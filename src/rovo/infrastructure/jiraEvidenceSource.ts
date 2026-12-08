import { route } from '@forge/api';
import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import { compactDates, found, parseWebUrl, selectCandidates } from './candidates';
import { listCommentedIssues, type IssueNode } from './jiraCommentActivity';
import { loadSiteUrl, readSiteJson } from './siteRequest';
import { listNodes, toUserAri } from '../../shared/infrastructure/teamworkGraph';

// TODO(D-08): TWG exposes no update date, so an issue only updated in the period is
// not suggested (accepted). `resolvedAt` is unverified on the site. See docs/DECISIONS.md.
export const issuesQuery = (operation: string, field: string): string => `
query ${operation}($userId: ID!, $after: String) {
  ${field}(userId: $userId, first: 25, after: $after) {
    edges { node { ... on JiraWorkItem { id key summary webUrl createdAt resolvedAt } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

export const SOURCES = [
  ['Fairview_ListAssignedIssues', 'atlassianUserAssignedJiraWorkItems'],
  ['Fairview_ListReportedIssues', 'atlassianUserReportedJiraWorkItems'],
] as const;

/** Comments are dropped when not read by then, inside the 8 s source budget. */
const COMMENTS_DEADLINE_MS = 6_500;

const ISSUE_KEY = /^[A-Z][A-Z0-9_]*-\d+$/;

interface RestIssue {
  readonly key?: string;
  readonly fields?: {
    readonly summary?: string;
    readonly created?: string;
    readonly updated?: string;
    readonly resolutiondate?: string | null;
    readonly comment?: {
      readonly comments?: readonly {
        readonly created?: string;
        readonly author?: { readonly accountId?: string };
      }[];
    };
  };
}

const toCandidate = (
  node: IssueNode,
  commentDates: readonly string[],
): readonly EvidenceCandidate[] =>
  node.key && node.webUrl
    ? [
        {
          type: 'JIRA',
          externalId: node.key,
          title: node.summary || node.key,
          url: node.webUrl,
          activityDates: compactDates(node.createdAt, node.resolvedAt, ...commentDates),
        },
      ]
    : [];

const issueKeyOf = (url: URL): string | undefined => {
  const raw = /\/browse\/([^/]+)/.exec(url.pathname)?.[1] ?? url.searchParams.get('selectedIssue');
  const key = raw?.toUpperCase();
  return key && ISSUE_KEY.test(key) ? key : undefined;
};

export const jiraEvidenceSource: EvidenceSource = {
  type: 'JIRA',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    const startedAt = Date.now();
    const userId = toUserAri(query.subjectAccountId);
    const groups = await Promise.all(
      SOURCES.map(([operation, field]) =>
        listNodes<IssueNode>(issuesQuery(operation, field), { userId }, field),
      ),
    );
    const owned = groups.flat();
    const commented = await listCommentedIssues(
      owned,
      query,
      COMMENTS_DEADLINE_MS - (Date.now() - startedAt),
    );
    const dates = new Map(commented.map((issue) => [issue.node.key, issue.dates]));
    const nodes = [...commented.map((issue) => issue.node), ...owned];
    return selectCandidates(
      nodes.flatMap((node) => toCandidate(node, dates.get(node.key) ?? [])),
      query,
    );
  },

  async findByUrl(value: string, query: EvidenceSearchQuery): Promise<EvidenceLookup> {
    const url = parseWebUrl(value);
    if (!url || /^\/wiki(\/|$)/.test(url.pathname)) return { kind: 'NOT_RECOGNISED' };
    const site = await loadSiteUrl();
    if (url.host !== site.host) return { kind: 'NOT_RECOGNISED' };
    const key = issueKeyOf(url);
    if (!key) return { kind: 'UNVERIFIABLE' };

    const issue = await readSiteJson<RestIssue>(
      route`/rest/api/3/issue/${key}?fields=summary,created,updated,resolutiondate,comment`,
    );
    const fields = issue?.fields;
    // A suggestion based on a comment must still verify after later updates.
    const commentDates = (fields?.comment?.comments ?? [])
      .filter((comment) => comment.author?.accountId === query.subjectAccountId)
      .map((comment) => comment.created);
    const activityDates = compactDates(
      fields?.created,
      fields?.updated,
      fields?.resolutiondate,
      ...commentDates,
    );
    if (!issue?.key || activityDates.length === 0) return { kind: 'UNVERIFIABLE' };
    return found({
      type: 'JIRA',
      externalId: issue.key,
      title: fields?.summary || issue.key,
      url: `${site.origin}/browse/${issue.key}`,
      activityDates,
    });
  },
};
