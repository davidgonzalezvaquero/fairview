import api, { type APIResponse } from '@forge/api';
import { isTransient, sendWithRetry } from '../../shared/infrastructure/retryTeamworkGraph';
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

const queryGraph = async <T>(query: string, variables: Record<string, unknown>): Promise<T> => {
  const { body } = await sendWithRetry<APIResponse, GraphResponse<T>>(() =>
    api.asUser().requestTeamworkGraph(query, variables, undefined, undefined),
  );
  if (body.errors?.length) {
    const failure = new Error(body.errors.map((error) => error.message).join('; '));
    // logError keeps the code but never the message: this tells the known intermittent error apart.
    throw isTransient(body) ? Object.assign(failure, { code: 'TWG_NOT_PERMITTED' }) : failure;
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

  /**
   * D-04: Teamwork Graph has no curated reports-to relation, so the manager stays
   * unresolved in the MVP. This is an expected state; no manager is invented.
   */
  async listManagers(accountIds: readonly string[]): Promise<readonly ManagerEntry[]> {
    return accountIds.map((accountId) => ({ accountId }));
  },
};
