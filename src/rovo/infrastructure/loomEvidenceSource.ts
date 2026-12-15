import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  EvidenceLookup,
  EvidenceSearchQuery,
  EvidenceSource,
} from '../../evidence/domain/ports';
import { listNodes, toUserAri } from '../../shared/infrastructure/teamworkGraph';
import { compactDates, found, parseWebUrl, selectCandidates } from './candidates';

const VIDEO_FIELDS = 'id name description createdAt updatedAt url playableDuration archived';

const createdQuery = `
query Fairview_ListCreatedLoomVideos($userId: ID!, $after: String) {
  atlassianUserCreatedLoomVideos(userId: $userId, first: 25, after: $after) {
    edges { node { ... on LoomVideo { ${VIDEO_FIELDS} } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

const linkedQuery = `
query Fairview_ListLinkedLoomVideos($userId: ID!, $since: String!, $after: String) {
  atlassianUserLinkedLoomVideos(userId: $userId, since: $since, first: 25, after: $after) {
    edges { node { ... on LoomVideo { ${VIDEO_FIELDS} } } }
    pageInfo { hasNextPage endCursor }
  }
}`;

const CREATED_FIELD = 'atlassianUserCreatedLoomVideos';
const LINKED_FIELD = 'atlassianUserLinkedLoomVideos';
const MAX_PAGES = 3;
const DAY_MS = 86_400_000;
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

interface LoomVideoNode {
  readonly id?: string;
  readonly name?: string | null;
  readonly description?: string | null;
  readonly createdAt?: string | null;
  readonly updatedAt?: string | null;
  readonly url?: string | null;
  readonly playableDuration?: number | null;
  readonly archived?: boolean | null;
}

const isLoomHost = (host: string): boolean => host === 'loom.com' || host.endsWith('.loom.com');

/** The id is the last path segment of `/share/<id>`; query strings (`?sid=`) are ignored. */
const videoIdOf = (value: string): string | undefined => {
  const url = parseWebUrl(value);
  if (!url || !isLoomHost(url.hostname)) return undefined;
  return /^\/share\/([^/]+)\/?$/.exec(url.pathname)?.[1];
};

/** Whole days from `periodFrom` to today, so the window covers the period. Minimum 1. */
const windowDays = (periodFrom: string): string => {
  const from = Date.parse(`${periodFrom.slice(0, 10)}T00:00:00Z`);
  const days = Number.isNaN(from) ? 1 : Math.floor((Date.now() - from) / DAY_MS);
  return `P${Math.max(1, days)}D`;
};

const detailOf = (node: LoomVideoNode): string | undefined => {
  const created = node.createdAt ? new Date(node.createdAt) : undefined;
  if (!created || Number.isNaN(created.getTime())) return undefined;
  const minutes = Math.max(1, Math.round((node.playableDuration ?? 0) / 60));
  return `${minutes} min · ${MONTHS[created.getUTCMonth()]} ${created.getUTCDate()}`;
};

const toCandidate = (node: LoomVideoNode): readonly EvidenceCandidate[] => {
  const id = node.url ? videoIdOf(node.url) : undefined;
  if (node.archived || !node.name || !node.url || !id) return [];
  return [
    {
      type: 'LOOM',
      externalId: id,
      title: node.name,
      url: node.url,
      ...(node.description ? { description: node.description } : {}),
      ...(detailOf(node) ? { detail: detailOf(node) } : {}),
      activityDates: compactDates(node.createdAt, node.updatedAt),
    },
  ];
};

const listVideos = async (query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> => {
  const userId = toUserAri(query.subjectAccountId);
  const [created, linked] = await Promise.all([
    listNodes<LoomVideoNode>(createdQuery, { userId }, CREATED_FIELD, undefined, MAX_PAGES),
    listNodes<LoomVideoNode>(
      linkedQuery,
      { userId, since: windowDays(query.periodFrom) },
      LINKED_FIELD,
      undefined,
      MAX_PAGES,
    ),
  ]);
  const byId = new Map<string, EvidenceCandidate>();
  for (const candidate of [...created, ...linked].flatMap(toCandidate)) {
    if (candidate.externalId && !byId.has(candidate.externalId)) {
      byId.set(candidate.externalId, candidate);
    }
  }
  return [...byId.values()];
};

export const loomEvidenceSource: EvidenceSource = {
  type: 'LOOM',

  async searchItems(query: EvidenceSearchQuery): Promise<readonly EvidenceCandidate[]> {
    return selectCandidates(await listVideos(query), query);
  },

  async findByUrl(value: string, query: EvidenceSearchQuery): Promise<EvidenceLookup> {
    const id = videoIdOf(value);
    if (!id) return { kind: 'NOT_RECOGNISED' };
    const match = (await listVideos(query)).find((candidate) => candidate.externalId === id);
    return match ? found(match) : { kind: 'NOT_RECOGNISED' };
  },
};
