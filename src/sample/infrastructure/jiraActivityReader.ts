import api, { route } from '@forge/api';
import type { EvidenceCandidate } from '../../evidence/domain/entities';
import { compactDates, isInPeriod } from '../../rovo/infrastructure/candidates';
import { loadSiteUrl } from '../../rovo/infrastructure/siteRequest';
import { logError } from '../../shared/logError';
import type { SampleEvidenceReader } from '../domain/ports';
import {
  SAMPLE_JIRA_BATCH_CONCURRENCY,
  SAMPLE_JQL_ACCOUNTS_PER_QUERY,
  SAMPLE_JQL_ISSUES_PER_PERSON,
  SAMPLE_JQL_MAX_ISSUES,
  SAMPLE_JQL_PAGE_SIZE,
} from '../domain/sampleConstants';
import { mapWithConcurrency } from '../domain/services/mapWithConcurrency';

const DAY_MS = 86_400_000;

interface SearchIssue {
  readonly key?: string;
  readonly fields?: {
    readonly summary?: string | null;
    readonly created?: string | null;
    readonly resolutiondate?: string | null;
    readonly assignee?: { readonly accountId?: string } | null;
    readonly reporter?: { readonly accountId?: string } | null;
    readonly comment?: {
      readonly comments?: readonly {
        readonly created?: string;
        readonly author?: { readonly accountId?: string };
      }[];
    } | null;
  };
}

interface SearchResponse {
  readonly issues?: readonly SearchIssue[];
  readonly nextPageToken?: string | null;
  readonly isLast?: boolean;
}

const quote = (accountId: string): string =>
  `"${accountId.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;

/**
 * Issues assigned to or reported by the people of a chunk, touched since one day before `from`
 * (JQL dates are read in the user's time zone: the extra day keeps the edge of the span in).
 * Most recently updated first, so a cut by the caps drops the oldest.
 */
export const buildActivityJql = (accountIds: readonly string[], from: string): string => {
  const start = new Date(Date.parse(from) - DAY_MS);
  if (Number.isNaN(start.getTime())) throw new Error('Invalid span');
  const list = accountIds.map(quote).join(',');
  return `(assignee in (${list}) OR reporter in (${list})) AND updated >= "${start
    .toISOString()
    .slice(0, 10)}" ORDER BY updated DESC`;
};

const searchPage = async (jql: string, pageToken: string | undefined): Promise<SearchResponse> => {
  // POST /rest/api/3/search/jql (enhanced search): `nextPageToken` pagination, no `startAt`.
  // Comments come with each issue, so no second call by key is needed.
  const response = await api.asUser().requestJira(route`/rest/api/3/search/jql`, {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify({
      jql,
      maxResults: SAMPLE_JQL_PAGE_SIZE,
      fields: ['summary', 'created', 'resolutiondate', 'assignee', 'reporter', 'comment'],
      ...(pageToken && { nextPageToken: pageToken }),
    }),
  });
  // The status only: the body carries other people's work and the request carries account ids.
  if (!response.ok) throw new Error(`Jira search failed with status ${response.status}`);
  return (await response.json()) as SearchResponse;
};

interface Collector {
  readonly people: ReadonlySet<string>;
  readonly from: string;
  readonly to: string;
  /** Set once the site address is known, before the first search. */
  origin: string;
  /** Per person, by issue key, so an issue seen by two searches counts once. */
  readonly found: Map<string, Map<string, EvidenceCandidate>>;
  pagesRead: number;
}

const fullOf = (collector: Collector, accountId: string): boolean =>
  (collector.found.get(accountId)?.size ?? 0) >= SAMPLE_JQL_ISSUES_PER_PERSON;

/**
 * Attributes the dates of one issue: `created` and `resolutiondate` to its assignee and reporter,
 * the date of each comment to its author. Only dates inside the span; comment bodies are never read.
 */
const collect = (collector: Collector, issue: SearchIssue): void => {
  const fields = issue.fields;
  if (!issue.key || !fields) return;
  const datesBy = new Map<string, string[]>();
  const add = (accountId: string | undefined, ...dates: (string | null | undefined)[]): void => {
    if (!accountId || !collector.people.has(accountId)) return;
    datesBy.set(accountId, [...(datesBy.get(accountId) ?? []), ...compactDates(...dates)]);
  };
  const owners = new Set([fields.assignee?.accountId, fields.reporter?.accountId]);
  for (const owner of owners) add(owner, fields.created, fields.resolutiondate);
  for (const comment of fields.comment?.comments ?? [])
    add(comment.author?.accountId, comment.created);

  const period = { periodFrom: collector.from, periodTo: collector.to };
  for (const [accountId, all] of datesBy) {
    const activityDates = all.filter((date) => isInPeriod(date, period));
    if (activityDates.length === 0) continue;
    const own = collector.found.get(accountId) ?? new Map<string, EvidenceCandidate>();
    // A person at their cap keeps what they have; an issue already kept is refreshed (no growth).
    if (own.size >= SAMPLE_JQL_ISSUES_PER_PERSON && !own.has(issue.key)) continue;
    own.set(issue.key, {
      type: 'JIRA',
      externalId: issue.key,
      title: fields.summary || issue.key,
      url: `${collector.origin}/browse/${issue.key}`,
      activityDates: [...new Set(activityDates)],
    });
    collector.found.set(accountId, own);
  }
};

const searchChunk = async (
  collector: Collector,
  accountIds: readonly string[],
  maxIssues: number,
  isOpen: () => boolean,
): Promise<void> => {
  const jql = buildActivityJql(accountIds, collector.from);
  let token: string | undefined;
  let read = 0;
  while (isOpen() && read < maxIssues) {
    let page: SearchResponse;
    try {
      page = await searchPage(jql, token);
    } catch (error) {
      logError('sample jira search failed', error);
      return;
    }
    collector.pagesRead += 1;
    const issues = page.issues ?? [];
    if (!isOpen()) return;
    for (const issue of issues) collect(collector, issue);
    read += issues.length;
    token = page.isLast ? undefined : (page.nextPageToken ?? undefined);
    // Nobody of this chunk can take more issues: older ones would be dropped anyway.
    if (!token || issues.length === 0 || accountIds.every((id) => fullOf(collector, id))) return;
  }
};

/**
 * Reads the Jira activity of the people of a set (D-07 point 15) with JQL, as the current user:
 * one search per `SAMPLE_JQL_ACCOUNTS_PER_QUERY` people (`POST /rest/api/3/search/jql`, pages by
 * `nextPageToken`), never one call per issue or person. Dates of a person: `created` and
 * `resolutiondate` of the issues they are assigned to or reported, plus the dates of their own
 * comments on those issues (issues a person only commented on are not searched: JQL cannot
 * select them without extra apps). Caps: `SAMPLE_JQL_MAX_ISSUES` issues in all, split evenly
 * among the searches, and `SAMPLE_JQL_ISSUES_PER_PERSON` per person. At `deadlineMs` it returns
 * what it has read; it rejects only if no page could be read. Errors carry no ids (D-03).
 */
export const jiraActivityReader: SampleEvidenceReader = {
  async readActivity({ subjectAccountIds, from, to, deadlineMs }) {
    const people = [...new Set(subjectAccountIds)];
    const chunks = Array.from(
      { length: Math.ceil(people.length / SAMPLE_JQL_ACCOUNTS_PER_QUERY) },
      (_, index) =>
        people.slice(
          index * SAMPLE_JQL_ACCOUNTS_PER_QUERY,
          (index + 1) * SAMPLE_JQL_ACCOUNTS_PER_QUERY,
        ),
    );
    const found = new Map<string, Map<string, EvidenceCandidate>>();
    const result = (): Map<string, readonly EvidenceCandidate[]> =>
      new Map(people.map((id) => [id, [...(found.get(id)?.values() ?? [])]] as const));
    if (chunks.length === 0) return result();

    let closed = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, Math.max(deadlineMs, 0));
    });
    const collector: Collector = {
      people: new Set(people),
      from,
      to,
      origin: '',
      found,
      pagesRead: 0,
    };
    const perChunk = Math.max(
      SAMPLE_JQL_PAGE_SIZE,
      Math.floor(SAMPLE_JQL_MAX_ISSUES / chunks.length),
    );
    const work = (async (): Promise<void> => {
      const site = await loadSiteUrl();
      collector.origin = site.origin;
      await mapWithConcurrency(chunks, SAMPLE_JIRA_BATCH_CONCURRENCY, (chunk) =>
        searchChunk(collector, chunk, perChunk, () => !closed),
      );
    })();
    // A failure after the deadline has nobody waiting for it.
    work.catch((error: unknown) => logError('sample jira activity failed', error));
    try {
      await Promise.race([work, deadline]);
    } finally {
      closed = true;
      clearTimeout(timer);
    }
    if (collector.pagesRead === 0) throw new Error('Jira activity could not be read');
    return result();
  },
};
