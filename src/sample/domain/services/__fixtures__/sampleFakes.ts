import type { IdProvider, RandomSource } from '../../../../assignment/domain/ports';
import type { EvidenceCandidate } from '../../../../evidence/domain/entities';
import type { TeamDirectoryGateway } from '../../../../participant/domain/ports';
import type { SampleDataRepository, SampleDataSet, SampleEvidenceReader } from '../../ports';

export const NOW = '2027-04-01T10:00:00.000Z';

export const sequentialIds = (): IdProvider => {
  let counter = 0;
  return { newId: () => `id-${++counter}` };
};

/** Deterministic and cycling, so every value of a range shows up. */
export const cyclingRandom = (): RandomSource => {
  let counter = 0;
  return { nextInt: (max) => counter++ % max };
};

export const MEMBERS = ['acc-a', 'acc-b', 'acc-c', 'acc-d', 'acc-e'];

export const directory = (
  members: readonly string[] = MEMBERS,
  teamId = 'team-1',
): TeamDirectoryGateway => ({
  listTeams: async () => [{ id: teamId, name: 'Platform' }],
  listTeamMembers: async (ids) =>
    ids.includes(teamId)
      ? members.map((accountId) => ({ accountId, displayName: `Name ${accountId}`, teamId }))
      : [],
  listManagers: async () => [],
});

/** A day inside each of the four periods of a set loaded at `NOW` (index = period `k`). */
export const ACTIVITY_DAYS = [
  '2027-03-10T00:00:00.000Z',
  '2026-11-15T00:00:00.000Z',
  '2026-08-15T00:00:00.000Z',
  '2026-05-15T00:00:00.000Z',
] as const;

export const candidate = (
  key: string,
  activityDay: string = ACTIVITY_DAYS[0],
): EvidenceCandidate => ({
  type: 'JIRA',
  externalId: key,
  title: `Title of ${key}`,
  url: `https://example.atlassian.net/browse/${key}`,
  activityDates: [activityDay],
});

/** Reader that returns what is given for each account, whatever the span (the domain shares it out). */
export const fakeReader = (
  byAccount: Readonly<Record<string, readonly EvidenceCandidate[]>>,
): SampleEvidenceReader & { readActivity: jest.Mock } => ({
  readActivity: jest.fn(
    async (input: { readonly subjectAccountIds: readonly string[] }) =>
      new Map(input.subjectAccountIds.map((id) => [id, byAccount[id] ?? []] as const)),
  ),
});

/** Several real teams by id: `{ 't1': ['a', 'b'] }`. A person in several lists belongs to several teams. */
export const teamsDirectory = (
  teams: Readonly<Record<string, readonly string[]>>,
): TeamDirectoryGateway => ({
  listTeams: async () => Object.keys(teams).map((id) => ({ id, name: `Team ${id}` })),
  listTeamMembers: async (ids) =>
    Object.entries(teams)
      .filter(([id]) => ids.includes(id))
      .flatMap(([teamId, members]) =>
        members.map((accountId) => ({ accountId, displayName: `Name ${accountId}`, teamId })),
      ),
  listManagers: async () => [],
});

export const fakeRepository = (): SampleDataRepository & {
  sets: SampleDataSet[];
  removed: string[][];
} => {
  const sets: SampleDataSet[] = [];
  const removed: string[][] = [];
  return {
    sets,
    removed,
    insertSet: async (set) => {
      sets.push(set);
    },
    countSampleReviews: async () => sets.length * 5,
    removeAll: async () => 5,
    removeByIds: async (ids) => {
      removed.push([...ids]);
    },
  };
};

/** Seeded and well spread, unlike the cycling source: distributions then follow their weights. */
export const lcg = (seed: number): RandomSource => {
  let state = seed;
  return {
    nextInt: (max) => {
      state = (state * 1103515245 + 12345) % 2147483648;
      return Math.floor((state / 2147483648) * max);
    },
  };
};
