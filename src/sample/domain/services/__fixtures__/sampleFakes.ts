import type { IdProvider, RandomSource } from '../../../../assignment/domain/ports';
import type { EvidenceCandidate } from '../../../../evidence/domain/entities';
import type { EvidenceSource } from '../../../../evidence/domain/ports';
import type { TeamDirectoryGateway } from '../../../../participant/domain/ports';
import type { SampleDataRepository, SampleDataSet } from '../../ports';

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

export const candidate = (key: string): EvidenceCandidate => ({
  type: 'JIRA',
  externalId: key,
  title: `Title of ${key}`,
  url: `https://example.atlassian.net/browse/${key}`,
  activityDates: ['2027-03-10T00:00:00.000Z'],
});

export const jiraSource = (
  byAccount: Readonly<Record<string, readonly EvidenceCandidate[]>>,
): EvidenceSource => ({
  type: 'JIRA',
  searchItems: async (query) => byAccount[query.subjectAccountId] ?? [],
  findByUrl: async () => ({ kind: 'NOT_RECOGNISED' }),
});

export const fakeRepository = (): SampleDataRepository & { sets: SampleDataSet[]; removed: string[][] } => {
  const sets: SampleDataSet[] = [];
  const removed: string[][] = [];
  return {
    sets,
    removed,
    insertSet: async (set) => {
      sets.push(set);
    },
    countSampleReviews: async () => sets.length * 2,
    removeAll: async () => 2,
    removeByIds: async (ids) => {
      removed.push([...ids]);
    },
  };
};
