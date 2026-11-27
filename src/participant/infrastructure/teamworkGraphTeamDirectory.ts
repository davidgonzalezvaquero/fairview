import api from '@forge/api';
import type {
  ManagerEntry,
  TeamDirectoryEntry,
  TeamDirectoryGateway,
  TeamMemberEntry,
} from '../domain/ports';

const USER_ARI_PREFIX = 'ari:cloud:identity::user/';

const TEAMS_QUERY = `
query Fairview_ListTeams($userId: ID!) {
  atlassianUserInTeams(userId: $userId, first: 25) {
    edges {
      node {
        __typename
        ... on AtlassianTeam { id displayName }
      }
    }
  }
}`;

const MEMBERS_QUERY = `
query Fairview_ListTeamMembers($teamAri: ID!) {
  atlassianTeamMembers(teamAri: $teamAri, first: 25) {
    edges {
      node {
        __typename
        ... on AtlassianUser { accountId name }
      }
    }
  }
}`;

/** Persisted Cypher query registered by the site admin (see docs/DECISIONS.md D-04). */
const MANAGER_QUERY_KEY = 'fairview-user-manager-reports-to';
const MANAGER_QUERY = `
query Fairview_GetManager($queryKey: String!, $queryParams: CypherRequestParams) {
  customQuery(queryKey: $queryKey, queryParams: $queryParams, first: 25) {
    edges {
      node {
        columns {
          value {
            __typename
            ... on CypherQueryResultNode {
              data {
                __typename
                ... on AtlassianUser { accountId name }
              }
            }
          }
        }
      }
    }
  }
}`;

interface GraphResponse<T> {
  readonly data?: T;
  readonly errors?: readonly { readonly message: string }[];
}

interface TeamsData {
  readonly atlassianUserInTeams?: {
    readonly edges?: readonly {
      readonly node?: { readonly id?: string; readonly displayName?: string };
    }[];
  };
}

interface MembersData {
  readonly atlassianTeamMembers?: {
    readonly edges?: readonly {
      readonly node?: { readonly accountId?: string; readonly name?: string };
    }[];
  };
}

interface ManagerData {
  readonly customQuery?: {
    readonly edges?: readonly {
      readonly node?: {
        readonly columns?: readonly {
          readonly value?: {
            readonly data?: { readonly accountId?: string; readonly name?: string };
          };
        }[];
      };
    }[];
  };
}

const queryGraph = async <T>(
  query: string,
  variables: Record<string, unknown>,
): Promise<T> => {
  const response = await api.asUser().requestTeamworkGraph(query, variables, undefined, undefined);
  const body = (await response.json()) as GraphResponse<T>;
  if (body.errors?.length) {
    throw new Error(body.errors.map((error) => error.message).join('; '));
  }
  if (!body.data) {
    throw new Error('Teamwork Graph returned no data');
  }
  return body.data;
};

const asText = (value: string | undefined): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value : undefined;

export const teamworkGraphTeamDirectory: TeamDirectoryGateway = {
  async listTeamsForUser(accountId: string): Promise<readonly TeamDirectoryEntry[]> {
    const data = await queryGraph<TeamsData>(TEAMS_QUERY, {
      userId: `${USER_ARI_PREFIX}${accountId}`,
    });
    return (data.atlassianUserInTeams?.edges ?? []).flatMap((edge) => {
      const id = asText(edge.node?.id);
      const name = asText(edge.node?.displayName);
      return id && name ? [{ id, name }] : [];
    });
  },

  async listTeamMembers(teamIds: readonly string[]): Promise<readonly TeamMemberEntry[]> {
    const groups = await Promise.all(
      teamIds.map(async (teamId) => {
        const data = await queryGraph<MembersData>(MEMBERS_QUERY, { teamAri: teamId });
        return (data.atlassianTeamMembers?.edges ?? []).flatMap((edge) => {
          const accountId = asText(edge.node?.accountId);
          const displayName = asText(edge.node?.name);
          return accountId && displayName ? [{ accountId, displayName, teamId }] : [];
        });
      }),
    );
    return groups.flat();
  },

  async listManagers(accountIds: readonly string[]): Promise<readonly ManagerEntry[]> {
    const entries = await Promise.all(
      accountIds.map(async (accountId) => {
        try {
          const data = await queryGraph<ManagerData>(MANAGER_QUERY, {
            queryKey: MANAGER_QUERY_KEY,
            queryParams: { userAri: `${USER_ARI_PREFIX}${accountId}` },
          });
          const node = data.customQuery?.edges?.[0]?.node?.columns?.[0]?.value?.data;
          const managerAccountId = asText(node?.accountId);
          return managerAccountId
            ? {
                accountId,
                managerAccountId,
                managerDisplayName: asText(node?.name),
              }
            : { accountId };
        } catch {
          // TODO(D-04): reports-to is not a curated query. Until the site admin
          // registers the persisted query, the manager stays unresolved; this
          // is an expected state, not an application error, so leave the UI
          // console and app logs clean and never invent a manager.
          return { accountId };
        }
      }),
    );
    return entries;
  },
};
