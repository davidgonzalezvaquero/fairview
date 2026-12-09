import type { EvidenceCandidate } from '../../evidence/domain/entities';
import {
  COMMENTS_QUERY,
  WORK_ISSUES_QUERY,
  type CommentNode,
  type IssueNode,
} from '../../rovo/infrastructure/jiraCommentActivity';
import { issuesQuery, SOURCES } from '../../rovo/infrastructure/jiraEvidenceSource';
import { compactDates, isInPeriod, toDay } from '../../rovo/infrastructure/candidates';
import { isUser, listNodes, toUserAri } from '../../shared/infrastructure/teamworkGraph';
import { logError } from '../../shared/logError';
import type { SampleEvidenceReader } from '../domain/ports';
import {
  SAMPLE_ACTIVITY_MAX_PAGES,
  SAMPLE_COMMENT_CONCURRENCY,
  SAMPLE_COMMENT_ISSUES_PER_PERSON,
} from '../domain/sampleConstants';

const DAY_MS = 86_400_000;
const MAX_COMMENT_PAGES = 2;
/** Share of the deadline given to the three lists; the comments get the rest. */
const LISTS_SHARE = 0.6;
const WORK_FIELD = 'atlassianUserWorkQuery';

interface ReadState {
  /** Assigned and reported issues, by id. */
  readonly owned: Map<string, IssueNode>;
  /** Issues of `atlassianUserWorkQuery`, by id (also those only commented on). */
  readonly worked: Map<string, IssueNode>;
  /** Days on which the subject commented, by issue id. */
  readonly commentDates: Map<string, string[]>;
  listsRead: number;
  closed: boolean;
}

const addNodes = (into: Map<string, IssueNode>, nodes: readonly IssueNode[]): void => {
  for (const node of nodes) if (node.id) into.set(node.id, node);
};

const readLists = async (userId: string, state: ReadState, budgetMs: number): Promise<void> => {
  const read = async (
    query: string,
    field: string,
    into: Map<string, IssueNode>,
  ): Promise<void> => {
    try {
      addNodes(
        into,
        await listNodes<IssueNode>(
          query,
          { userId },
          field,
          undefined,
          SAMPLE_ACTIVITY_MAX_PAGES,
          budgetMs,
        ),
      );
      state.listsRead += 1;
    } catch (error) {
      // No ids: the error is rebuilt by `listNodes`, the account is not part of the message (D-03).
      logError('sample activity list failed', error);
    }
  };
  await Promise.all([
    ...SOURCES.map(([operation, field]) => read(issuesQuery(operation, field), field, state.owned)),
    read(WORK_ISSUES_QUERY, WORK_FIELD, state.worked),
  ]);
};

const readComments = async (
  accountId: string,
  from: string,
  to: string,
  state: ReadState,
): Promise<void> => {
  const sinceDays = Math.ceil((Date.now() - Date.parse(`${toDay(from)}T00:00:00Z`)) / DAY_MS) + 1;
  if (!(sinceDays > 0)) return;
  const all = new Map([...state.worked, ...state.owned]);
  // Issues that only a comment can bring into the span go first (they are not assigned or reported).
  const issues = [...all]
    .sort(([a], [b]) => Number(state.owned.has(a)) - Number(state.owned.has(b)))
    .slice(0, SAMPLE_COMMENT_ISSUES_PER_PERSON);

  const queue = [...issues];
  const worker = async (): Promise<void> => {
    while (!state.closed) {
      const next = queue.shift();
      if (!next) return;
      const [issueId] = next;
      try {
        const comments = await listNodes<CommentNode>(
          COMMENTS_QUERY,
          { issueId, since: `P${sinceDays}D` },
          'jiraWorkItemComments',
          undefined,
          MAX_COMMENT_PAGES,
        );
        const dates = comments.flatMap((comment) =>
          comment.createdAt &&
          isUser(comment.author, accountId) &&
          isInPeriod(comment.createdAt, { periodFrom: from, periodTo: to })
            ? [comment.createdAt]
            : [],
        );
        if (dates.length > 0) state.commentDates.set(issueId, dates);
      } catch (error) {
        logError('sample activity comments failed', error);
      }
    }
  };
  await Promise.all(Array.from({ length: SAMPLE_COMMENT_CONCURRENCY }, worker));
};

const toCandidate = (
  node: IssueNode,
  commentDates: readonly string[],
  isOwned: boolean,
): readonly EvidenceCandidate[] =>
  // An issue that only shows in the work feed (watched, mentioned) counts only through the
  // person's own comments: its creation or resolution was someone else's.
  node.key && node.webUrl && (isOwned || commentDates.length > 0)
    ? [
        {
          type: 'JIRA',
          externalId: node.key,
          title: node.summary || node.key,
          url: node.webUrl,
          activityDates: isOwned
            ? compactDates(node.createdAt, node.resolvedAt, ...commentDates)
            : compactDates(...commentDates),
        },
      ]
    : [];

/**
 * Reads the Jira activity of one person from the Teamwork Graph, as the current user (D-07
 * point 15). The queries accept no date filter (documented arguments: `userId`, `first`,
 * `after`), so the three lists are paginated to the end (up to `SAMPLE_ACTIVITY_MAX_PAGES` each,
 * without the cap of 100 of suggest-evidence) and every date is kept for the caller to share out
 * per period. Comments: one call per issue, not per period. Only Jira work items, no JQL, no REST.
 * At `deadlineMs` it returns what it has; it rejects only if no list could be read.
 */
export const twgJiraActivityReader: SampleEvidenceReader = {
  async readActivity({ subjectAccountId, from, to, deadlineMs }) {
    const userId = toUserAri(subjectAccountId);
    const state: ReadState = {
      owned: new Map(),
      worked: new Map(),
      commentDates: new Map(),
      listsRead: 0,
      closed: false,
    };
    let timer: ReturnType<typeof setTimeout> | undefined;
    const deadline = new Promise<void>((resolve) => {
      timer = setTimeout(resolve, Math.max(deadlineMs, 0));
    });
    const work = (async (): Promise<void> => {
      await readLists(userId, state, Math.max(1_000, Math.floor(deadlineMs * LISTS_SHARE)));
      if (state.listsRead > 0) await readComments(subjectAccountId, from, to, state);
    })();
    try {
      await Promise.race([work, deadline]);
    } finally {
      state.closed = true;
      clearTimeout(timer);
    }
    // A failure after the deadline has nobody waiting for it.
    work.catch((error: unknown) => logError('sample activity read failed', error));
    if (state.listsRead === 0) throw new Error('Teamwork Graph activity could not be read');

    const period = { periodFrom: from, periodTo: to };
    const byKey = new Map<string, EvidenceCandidate>();
    for (const [id, node] of new Map([...state.worked, ...state.owned])) {
      for (const candidate of toCandidate(
        node,
        state.commentDates.get(id) ?? [],
        state.owned.has(id),
      )) {
        if (candidate.activityDates.some((date) => isInPeriod(date, period))) {
          byKey.set(candidate.externalId ?? candidate.url, candidate);
        }
      }
    }
    return [...byKey.values()];
  },
};
