import type { EvidenceCandidate, EvidencePeriod } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import {
  compactDates,
  found,
  isInPeriod,
  isSameUrl,
  parseWebUrl,
  selectCandidates,
  toDay,
} from './candidates';
import {
  isUser,
  listNodes,
  toUserAri,
  type GraphUserRef,
} from '../../shared/infrastructure/teamworkGraph';

const MAX_GOALS = 10;

// TODO(D-08): unverified on the site (no goals there). The curated query also returns
// viewed or favorited goals and the role values are undocumented, so goals are kept
// only when the subject owns or updates them, among at most MAX_GOALS (owned first).
// See docs/DECISIONS.md.
const GOALS_QUERY = `
query Fairview_ListEvidenceGoals($userId: ID!, $after: String) {
  atlassianUserGoalsAndProjects(userId: $userId, first: 25, after: $after) {
    edges {
      node { ... on AtlassianGoal { id name url createdAt owner { ... on AtlassianUser { id } } } }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

const UPDATES_QUERY = `
query Fairview_ListGoalUpdates($goalId: ID!, $after: String) {
  atlassianGoalUpdates(goalId: $goalId, first: 25, after: $after) {
    edges {
      node { ... on AtlassianGoalUpdate { createdAt url creator { ... on AtlassianUser { id } } } }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface GoalNode {
  readonly id?: string | null;
  readonly name?: string | null;
  readonly url?: string | null;
  readonly createdAt?: string | null;
  readonly owner?: GraphUserRef | null;
}

interface UpdateNode {
  readonly createdAt?: string | null;
  readonly url?: string | null;
  readonly creator?: GraphUserRef | null;
}

type CompleteGoalNode = GoalNode & {
  readonly id: string;
  readonly name: string;
  readonly url: string;
};

interface Goal {
  readonly node: CompleteGoalNode;
  readonly updates: readonly UpdateNode[];
}

const isComplete = (node: GoalNode): node is CompleteGoalNode =>
  Boolean(node.id && node.name && node.url);

const listGoals = async (query: EvidenceSearchQuery): Promise<readonly Goal[]> => {
  const accountId = query.subjectAccountId;
  const nodes = await listNodes<GoalNode>(
    GOALS_QUERY,
    { userId: toUserAri(accountId) },
    'atlassianUserGoalsAndProjects',
  );
  const unique = [...new Map(nodes.filter(isComplete).map((node) => [node.id, node])).values()];
  const owned = (node: GoalNode): boolean => isUser(node.owner, accountId);
  const selected = unique.sort((a, b) => Number(owned(b)) - Number(owned(a))).slice(0, MAX_GOALS);
  const isOlder = (update: UpdateNode): boolean =>
    Boolean(update.createdAt && toDay(update.createdAt) < toDay(query.periodFrom));

  const goals = await Promise.all(
    selected.map(async (node) => ({
      node,
      // Newest first: nothing older than the period is needed.
      updates: await listNodes<UpdateNode>(
        UPDATES_QUERY,
        { goalId: node.id },
        'atlassianGoalUpdates',
        (page) => page.some(isOlder),
      ),
    })),
  );
  return goals.filter(
    ({ node, updates }) => owned(node) || updates.some((u) => isUser(u.creator, accountId)),
  );
};

/** Links to the newest update of the period, or to the goal when there is none. */
const toCandidate = ({ node, updates }: Goal, period: EvidencePeriod): EvidenceCandidate => {
  const newest = updates
    .filter((u) => u.url && u.createdAt && isInPeriod(u.createdAt, period))
    .sort((a, b) => String(b.createdAt).localeCompare(String(a.createdAt)))[0];
  return {
    type: 'GOAL',
    externalId: node.id,
    title: node.name,
    url: newest?.url ?? node.url,
    activityDates: compactDates(node.createdAt, ...updates.map((u) => u.createdAt)),
  };
};

export const goalEvidenceSource: EvidenceSource = {
  type: 'GOAL',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    const goals = await listGoals(query);
    return selectCandidates(
      goals.map((goal) => toCandidate(goal, query)),
      query,
    );
  },

  async findByUrl(url: string, query: EvidenceSearchQuery): Promise<EvidenceLookup> {
    if (!parseWebUrl(url)) return { kind: 'NOT_RECOGNISED' };
    for (const goal of await listGoals(query)) {
      const urls = compactDates(goal.node.url, ...goal.updates.map((u) => u.url));
      const match = urls.find((candidateUrl) => isSameUrl(candidateUrl, url));
      if (match) return found({ ...toCandidate(goal, query), url: match });
    }
    return { kind: 'NOT_RECOGNISED' };
  },
};
