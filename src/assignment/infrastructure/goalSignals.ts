import api, { type APIResponse } from '@forge/api';
import {
  graphErrorCode,
  graphFailure,
  graphStatusCode,
} from '../../shared/infrastructure/graphErrorCode';
import { sendWithRetry } from '../../shared/infrastructure/retryTeamworkGraph';
import { assertAccountId, mapWithLimit, SIGNAL_LIMITS } from './signalQuery';

const USER_ARI_PREFIX = 'ari:cloud:identity::user/';
const GOALS_FIELD = 'atlassianUserGoalsAndProjects';

// TODO(D-10): goals have no period filter, and without `roles` the curated query also
// returns viewed or favorited goals; the role values are undocumented. Not verified on the
// site either: the probe returned no goals and never queried another user. See docs/DECISIONS.md.
const GOALS_QUERY = `
query Fairview_ListUserGoals($userId: ID!, $after: String) {
  atlassianUserGoalsAndProjects(userId: $userId, first: 25, after: $after) {
    edges {
      node {
        __typename
        ... on AtlassianGoal { id }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface GoalsResponse {
  readonly data?: {
    readonly atlassianUserGoalsAndProjects?: {
      readonly edges?: readonly ({ readonly node?: { readonly id?: string } | null } | null)[];
      readonly pageInfo?: { readonly hasNextPage?: boolean; readonly endCursor?: string };
    };
  };
  readonly errors?: readonly { readonly message: string }[];
}

const listGoalIds = async (accountId: string): Promise<ReadonlySet<string>> => {
  const userId = `${USER_ARI_PREFIX}${assertAccountId(accountId)}`;
  const goals = new Set<string>();
  let after: string | undefined;

  for (let page = 0; page < SIGNAL_LIMITS.goalPages; page += 1) {
    const { response, body } = await sendWithRetry<APIResponse, GoalsResponse>(() =>
      api.asUser().requestTeamworkGraph(GOALS_QUERY, { userId, after }, undefined, undefined),
    );
    if (!response.ok) {
      throw graphFailure(
        'Teamwork Graph goals query failed',
        graphStatusCode(GOALS_FIELD, response.status),
      );
    }
    const connection = body.data?.atlassianUserGoalsAndProjects;
    if (!connection) {
      throw graphFailure(
        'Teamwork Graph goals query failed',
        body.errors?.length
          ? graphErrorCode(body.errors, GOALS_FIELD)
          : `TWG_${GOALS_FIELD}_NO_DATA`,
      );
    }
    // A partial result keeps its good items, as in `listNodes`.
    if (body.errors?.length) {
      console.warn(`Teamwork Graph partial result: ${graphErrorCode(body.errors, GOALS_FIELD)}`);
    }
    // Projects match no fragment, so they carry no id and are not counted.
    for (const edge of connection.edges ?? []) {
      if (edge?.node?.id) goals.add(edge.node.id);
    }
    after = connection.pageInfo?.hasNextPage ? connection.pageInfo.endCursor : undefined;
    if (!after) break;
  }
  return goals;
};

export const loadGoalsByUser = async (
  userIds: readonly string[],
): Promise<ReadonlyMap<string, ReadonlySet<string>>> =>
  new Map(await mapWithLimit(userIds, async (id) => [id, await listGoalIds(id)] as const));
