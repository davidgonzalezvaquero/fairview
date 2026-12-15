import type { TeamDirectoryGateway } from '../../../../participant/domain/ports';
import { getSampleDataStatus } from '../getSampleDataStatus';
import { removeSampleData } from '../removeSampleData';
import { fakeRepository } from '../__fixtures__/sampleFakes';

const members = (teamId: string, count: number) =>
  Array.from({ length: count }, (_, index) => ({
    accountId: `${teamId}-${index}`,
    displayName: 'n',
    teamId,
  }));

const directory = (): TeamDirectoryGateway => ({
  listTeams: async () => [
    { id: 'big', name: 'Zeta' },
    { id: 'small', name: 'Alpha' },
    { id: 'four', name: 'Beta' },
  ],
  listTeamMembers: async () => [
    ...members('big', 6),
    ...members('small', 3),
    ...members('four', 4),
  ],
  listManagers: async () => [],
});

describe('getSampleDataStatus', () => {
  it('keeps teams of 4 or more, sorted by name', async () => {
    const result = await getSampleDataStatus({ directory: directory(), samples: fakeRepository() });
    expect(result).toEqual({
      ok: true,
      value: {
        teams: [
          { id: 'four', name: 'Beta', memberCount: 4 },
          { id: 'big', name: 'Zeta', memberCount: 6 },
        ],
        minTeamSize: 4,
        maxTeams: 5,
        maxPeople: 20,
        sampleReviewCount: 0,
      },
    });
  });

  it('returns no teams when none is big enough', async () => {
    const result = await getSampleDataStatus({
      directory: { ...directory(), listTeamMembers: async () => members('small', 3) },
      samples: fakeRepository(),
    });
    expect(result.ok && result.value.teams).toEqual([]);
  });
});

describe('removeSampleData', () => {
  it('returns how many reviews were removed', async () => {
    expect(await removeSampleData({ samples: fakeRepository() })).toEqual({
      ok: true,
      value: { reviewsRemoved: 5 },
    });
  });
});
