import api, { route, type APIResponse } from '@forge/api';
import { toPeriod, type Period } from '../../shared/infrastructure/queryPeriod';
import { assertAccountId } from '../../shared/infrastructure/accountId';
import type { ProjectMembership } from '../domain/entities';
import type { ProjectMembershipReader } from '../domain/ports';

/** Provisional bound so the read fits in a resolver: the 1000 most recently updated issues. */
const MAX_PAGES = 10;
const ISSUES_PER_PAGE = 100;

interface UserRef {
  readonly accountId?: string;
}

interface Issue {
  readonly fields?: {
    readonly assignee?: UserRef | null;
    readonly reporter?: UserRef | null;
    readonly project?: { readonly key?: string; readonly name?: string } | null;
  };
}

interface SearchPage {
  readonly issues?: readonly Issue[];
  readonly nextPageToken?: string;
}

/** Sends one JQL search body under a given identity (user or app). */
export type JiraSearchRequester = (
  body: string,
) => Promise<Pick<APIResponse, 'ok' | 'status' | 'json'>>;

const buildJql = (participantIds: readonly string[], period: Period): string => {
  const users = participantIds.map((id) => `"${assertAccountId(id)}"`).join(', ');
  return (
    `(assignee in (${users}) OR reporter in (${users}))` +
    ` AND updated >= "${period.from}" AND updated < "${period.toExclusive}" ORDER BY updated DESC`
  );
};

const searchIssues = async (
  request: JiraSearchRequester,
  jql: string,
): Promise<readonly Issue[]> => {
  const issues: Issue[] = [];
  let nextPageToken: string | undefined;

  for (let page = 0; page < MAX_PAGES; page += 1) {
    const response = await request(
      JSON.stringify({
        jql,
        fields: ['assignee', 'reporter', 'project'],
        maxResults: ISSUES_PER_PAGE,
        nextPageToken,
      }),
    );
    if (!response.ok) throw new Error(`Jira search failed with status ${response.status}`);
    const body = (await response.json()) as SearchPage;
    issues.push(...(body.issues ?? []));
    nextPageToken = body.nextPageToken;
    if (!nextPageToken) break;
  }
  if (nextPageToken) {
    console.warn(`Project membership truncated at ${MAX_PAGES * ISSUES_PER_PAGE} issues`);
  }
  return issues;
};

const groupByProject = (
  issues: readonly Issue[],
  participantIds: readonly string[],
): readonly ProjectMembership[] => {
  const wanted = new Set(participantIds);
  const projects = new Map<string, { readonly name: string; readonly members: Set<string> }>();

  for (const { fields } of issues) {
    const key = fields?.project?.key;
    const name = fields?.project?.name;
    const members = [fields?.assignee?.accountId, fields?.reporter?.accountId].filter(
      (id): id is string => id !== undefined && wanted.has(id),
    );
    if (!key || !name || members.length === 0) continue;
    const project = projects.get(key) ?? { name, members: new Set<string>() };
    members.forEach((id) => project.members.add(id));
    projects.set(key, project);
  }

  return [...projects]
    .map(([projectKey, project]) => ({
      projectKey,
      projectName: project.name,
      memberAccountIds: [...project.members],
    }))
    .sort((left, right) => left.projectName.localeCompare(right.projectName, 'en'));
};

export const createProjectMembershipReader = (
  request: JiraSearchRequester,
): ProjectMembershipReader => ({
  async listProjects({ periodFrom, periodTo, participantIds }) {
    if (participantIds.length === 0) return [];
    const jql = buildJql(participantIds, toPeriod(periodFrom, periodTo));
    return groupByProject(await searchIssues(request, jql), participantIds);
  },
});

type JiraClient = Pick<ReturnType<typeof api.asUser>, 'requestJira'>;

const searchAs =
  (client: () => JiraClient): JiraSearchRequester =>
  (body) =>
    client().requestJira(route`/rest/api/3/search/jql`, {
      method: 'POST',
      headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body,
    });

/** Reads as the current user. */
export const userProjectMembershipReader: ProjectMembershipReader = createProjectMembershipReader(
  searchAs(() => api.asUser()),
);

/** For the summary consumer: the app sees the same projects as HR on david-dev (spike-d16.md). */
export const appProjectMembershipReader: ProjectMembershipReader = createProjectMembershipReader(
  searchAs(() => api.asApp()),
);
