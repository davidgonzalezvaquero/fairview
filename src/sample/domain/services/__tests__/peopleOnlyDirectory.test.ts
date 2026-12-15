import type { PeopleFilter } from '../../ports';
import { peopleOnlyDirectory } from '../peopleOnlyDirectory';
import { getSampleDataStatus } from '../getSampleDataStatus';
import { resolveSampleTeams } from '../resolveSampleTeams';
import { selectSamplePeople } from '../selectSamplePeople';
import { fakeRepository, teamsDirectory } from '../__fixtures__/sampleFakes';

const BOTS = new Set(['bot-1', 'bot-2']);
const filter = (): PeopleFilter & { keepPeople: jest.Mock } => ({
  keepPeople: jest.fn(async (ids: readonly string[]) => new Set(ids.filter((id) => !BOTS.has(id)))),
});

const TEAMS = {
  // 4 people and 1 bot: with the filter it still reaches 4.
  a: ['a1', 'a2', 'a3', 'a4', 'bot-1'],
  // 3 people and 2 bots: 5 members before, only 3 people.
  b: ['b1', 'b2', 'b3', 'bot-1', 'bot-2'],
};

describe('peopleOnlyDirectory', () => {
  it('drops apps and bots from the members, once per read, whatever the number of teams', async () => {
    const people = filter();
    const directory = peopleOnlyDirectory(teamsDirectory(TEAMS), people);
    const members = await directory.listTeamMembers(['a', 'b']);
    expect(members.map((member) => member.accountId).sort()).toEqual([
      'a1',
      'a2',
      'a3',
      'a4',
      'b1',
      'b2',
      'b3',
    ]);
    expect(people.keepPeople).toHaveBeenCalledTimes(1);
    // A bot in two teams is asked about once.
    expect(people.keepPeople.mock.calls[0]![0].filter((id: string) => id === 'bot-1')).toHaveLength(
      1,
    );
  });

  it('keeps teams as they are and does not ask Jira when there are no members', async () => {
    const people = filter();
    const directory = peopleOnlyDirectory(teamsDirectory({}), people);
    expect(await directory.listTeams()).toEqual([]);
    expect(await directory.listTeamMembers([])).toEqual([]);
    expect(people.keepPeople).not.toHaveBeenCalled();
  });

  it('does not count bots in the team sizes of the picker', async () => {
    const result = await getSampleDataStatus({
      directory: peopleOnlyDirectory(teamsDirectory(TEAMS), filter()),
      samples: fakeRepository(),
    });
    // Without the filter both teams would show 5.
    expect(result.ok && result.value.teams).toEqual([{ id: 'a', name: 'Team a', memberCount: 4 }]);
  });

  it('keeps bots out of the resolved teams and rejects a team that is only big with bots', async () => {
    const directory = peopleOnlyDirectory(teamsDirectory(TEAMS), filter());
    const ok = await resolveSampleTeams(['a'], directory);
    expect(ok.ok && ok.value.teams[0]?.accountIds).toEqual(['a1', 'a2', 'a3', 'a4']);
    expect(await resolveSampleTeams(['b'], directory)).toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('gives selectSamplePeople no bot to pick', async () => {
    const directory = peopleOnlyDirectory(teamsDirectory(TEAMS), filter());
    const teams = await resolveSampleTeams(['a'], directory);
    if (!teams.ok) throw new Error('unexpected');
    const picked = selectSamplePeople(teams.value.teams, 'a1');
    expect(picked.map((person) => person.accountId).some((id) => BOTS.has(id))).toBe(false);
  });

  it('fails the read when Jira cannot be asked, instead of showing bots', async () => {
    const failing: PeopleFilter = { keepPeople: async () => Promise.reject(new Error('jira')) };
    const directory = peopleOnlyDirectory(teamsDirectory(TEAMS), failing);
    await expect(directory.listTeamMembers(['a'])).rejects.toThrow('jira');
  });
});
