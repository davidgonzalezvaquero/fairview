import api, { type APIResponse } from '@forge/api';
import { isTransient, sendWithRetry } from '../../shared/infrastructure/retryTeamworkGraph';
import type {
  ManagerEntry,
  TeamDirectoryEntry,
  TeamDirectoryGateway,
  TeamMemberEntry,
} from '../domain/ports';

/**
 * Persisted Cypher query `MATCH (team:AtlassianTeam) RETURN team`, registered for this app
 * (D-06). Registered queries are immutable: changing the text means registering a new key.
 */
const TEAMS_QUERY_KEY = 'b859d83d-3381-451b-836f-cb26fe862e05';
/** Both queries return 25 rows per page, so this is 1000 rows. */
const MAX_PAGES = 40;
const PARALLEL_TEAMS = 10;

const TEAMS_QUERY = `
query Fairview_ListTeams($queryKey: String!, $after: String) {
  customQuery(queryKey: $queryKey, first: 25, after: $after) {
    edges {
      node {
        columns {
          value {
            ... on CypherQueryResultNode {
              data {
                ... on AtlassianTeam { id displayName description smallAvatarImageUrl }
              }
            }
          }
        }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

const MEMBERS_QUERY = `
query Fairview_ListTeamMembers($teamAri: ID!, $after: String) {
  atlassianTeamMembers(teamAri: $teamAri, first: 25, after: $after) {
    edges {
      node {
        __typename
        ... on AtlassianUser { accountId name }
      }
    }
    pageInfo { hasNextPage endCursor }
  }
}`;

interface GraphResponse<T> {
  readonly data?: T;
  readonly errors?: readonly {
    readonly message: string;
    readonly path?: readonly unknown[];
    readonly extensions?: {
      readonly errorType?: unknown;
      readonly classification?: unknown;
      readonly statusCode?: unknown;
    };
  }[];
}

const token = (value: unknown): string | undefined =>
  (typeof value === 'string' && /^[A-Za-z0-9_]{1,40}$/.test(value)) || typeof value === 'number'
    ? String(value)
    : undefined;

/**
 * Failing field, error type and status, e.g. `TWG_customQuery_DataFetchingException_404`:
 * logError keeps it, never the message (D-03).
 */
const graphErrorCode = (
  errors: NonNullable<GraphResponse<unknown>['errors']>,
  field: string,
): string => {
  const first = errors[0];
  const extensions = first?.extensions;
  const parts = [
    token(first?.path?.[0]) ?? field,
    token(extensions?.errorType ?? extensions?.classification),
    token(extensions?.statusCode),
  ].filter((part): part is string => part !== undefined);
  return parts.length > 0 ? `TWG_${parts.join('_')}`.slice(0, 64) : 'TWG_ERROR';
};

interface Connection<N> {
  readonly edges?: readonly { readonly node?: N }[];
  readonly pageInfo?: { readonly hasNextPage?: boolean; readonly endCursor?: string | null };
}

interface TeamRow {
  readonly columns?: readonly {
    readonly value?: {
      readonly data?: {
        readonly id?: string;
        readonly displayName?: string;
        readonly description?: string;
        readonly smallAvatarImageUrl?: string;
      };
    };
  }[];
}

interface MemberNode {
  readonly accountId?: string;
  readonly name?: string;
}

/** `field` names the queried root field in the log when the error has no `path`. */
const queryGraph = async <T>(
  query: string,
  variables: Record<string, unknown>,
  field: 'customQuery' | 'atlassianTeamMembers',
): Promise<T> => {
  const { body } = await sendWithRetry<APIResponse, GraphResponse<T>>(() =>
    api.asUser().requestTeamworkGraph(query, variables, undefined, undefined),
  );
  if (body.errors?.length) {
    const failure = new Error(body.errors.map((error) => error.message).join('; '));
    // logError keeps the code but never the message: this tells the known intermittent error apart.
    throw Object.assign(failure, {
      code: isTransient(body) ? 'TWG_NOT_PERMITTED' : graphErrorCode(body.errors, field),
    });
  }
  if (!body.data) {
    throw Object.assign(new Error('Teamwork Graph returned no data'), { code: 'TWG_NO_DATA' });
  }
  return body.data;
};

/** A page can be short or empty after permission filtering: only `hasNextPage` ends the list. */
const readAllPages = async <N>(
  readPage: (after: string | null) => Promise<Connection<N> | null | undefined>,
): Promise<readonly N[]> => {
  const nodes: N[] = [];
  let after: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const connection: Connection<N> | null | undefined = await readPage(after);
    if (!connection) throw new Error('Teamwork Graph returned no data');
    nodes.push(...(connection.edges ?? []).flatMap((edge) => (edge.node ? [edge.node] : [])));
    const { hasNextPage, endCursor } = connection.pageInfo ?? {};
    if (!hasNextPage || !endCursor) return nodes;
    after = endCursor;
  }
  throw new Error('Too many pages from Teamwork Graph');
};

const asText = (value: string | undefined): string | undefined =>
  typeof value === 'string' && value.trim().length > 0 ? value : undefined;

const listMembersOf = async (teamId: string): Promise<readonly TeamMemberEntry[]> => {
  const nodes = await readAllPages<MemberNode>(async (after) => {
    const data = await queryGraph<{ readonly atlassianTeamMembers?: Connection<MemberNode> }>(
      MEMBERS_QUERY,
      { teamAri: teamId, after },
      'atlassianTeamMembers',
    );
    return data.atlassianTeamMembers;
  });
  return nodes.flatMap((node) => {
    const accountId = asText(node.accountId);
    const displayName = asText(node.name);
    return accountId && displayName ? [{ accountId, displayName, teamId }] : [];
  });
};

export const teamworkGraphTeamDirectory: TeamDirectoryGateway = {
  /** Every team of the site the current user can see, not only the ones they belong to. */
  async listTeams(): Promise<readonly TeamDirectoryEntry[]> {
    const rows = await readAllPages<TeamRow>(async (after) => {
      const data = await queryGraph<{ readonly customQuery?: Connection<TeamRow> | null }>(
        TEAMS_QUERY,
        { queryKey: TEAMS_QUERY_KEY, after },
        'customQuery',
      );
      return data.customQuery;
    });
    return rows.flatMap((row) => {
      const team = row.columns?.[0]?.value?.data;
      const id = asText(team?.id);
      const name = asText(team?.displayName);
      const avatarUrl = asText(team?.smallAvatarImageUrl);
      const description = asText(team?.description);
      return id && name
        ? [{ id, name, ...(avatarUrl && { avatarUrl }), ...(description && { description }) }]
        : [];
    });
  },

  /** A site can have many teams: they are read in batches, keeping the order given. */
  async listTeamMembers(teamIds: readonly string[]): Promise<readonly TeamMemberEntry[]> {
    const members: TeamMemberEntry[] = [];
    for (let start = 0; start < teamIds.length; start += PARALLEL_TEAMS) {
      const batch = teamIds.slice(start, start + PARALLEL_TEAMS);
      members.push(...(await Promise.all(batch.map(listMembersOf))).flat());
    }
    return members;
  },

  /**
   * D-04: Teamwork Graph has no curated reports-to relation, so the manager stays
   * unresolved in the MVP. This is an expected state; no manager is invented.
   */
  async listManagers(accountIds: readonly string[]): Promise<readonly ManagerEntry[]> {
    return accountIds.map((accountId) => ({ accountId }));
  },
};
