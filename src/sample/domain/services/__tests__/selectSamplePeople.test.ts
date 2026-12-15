import { SAMPLE_MAX_PEOPLE } from '../../sampleConstants';
import { selectSamplePeople } from '../selectSamplePeople';

const team = (id: string, count: number) => ({
  id,
  accountIds: Array.from(
    { length: count },
    (_, index) => `${id}-${String(index).padStart(2, '0')}`,
  ),
});

const idsOf = (people: readonly { accountId: string }[]): string[] =>
  people.map((person) => person.accountId);

describe('selectSamplePeople', () => {
  it('keeps a small team and adds the loader to the first team when they are not a member', () => {
    const people = selectSamplePeople([team('t1', 5)], 'loader');
    expect(idsOf(people).sort()).toEqual([...team('t1', 5).accountIds, 'loader'].sort());
    expect(people.find((p) => p.accountId === 'loader')?.teamId).toBe('t1');
  });

  it('does not duplicate a loader who is in the team and keeps them in it', () => {
    const people = selectSamplePeople([team('t1', 5)], 't1-02');
    expect(people).toHaveLength(5);
    expect(new Set(idsOf(people)).size).toBe(5);
  });

  it('cuts a big team to the cap, always keeping the loader, and is deterministic', () => {
    for (const actor of ['loader', 't1-19', 't1-00']) {
      const people = selectSamplePeople([team('t1', 20)], actor);
      expect(people).toHaveLength(SAMPLE_MAX_PEOPLE);
      expect(idsOf(people)).toContain(actor);
      const reversed = { id: 't1', accountIds: [...team('t1', 20).accountIds].reverse() };
      expect(selectSamplePeople([reversed], actor)).toEqual(people);
    }
  });

  it('three teams of 4 give 4 + 4 + 4 and the loader outside is on top of them', () => {
    const teams = [team('a', 4), team('b', 4), team('c', 4)];
    expect(selectSamplePeople(teams, 'a-01')).toHaveLength(12);
    const people = selectSamplePeople(teams, 'loader');
    expect(people).toHaveLength(13);
    expect(people[0]).toEqual({ accountId: 'loader', teamId: 'a' });
  });

  it('shares the room one person per team in turn and keeps 4 in each team', () => {
    const people = selectSamplePeople([team('a', 20), team('b', 4)], 'loader');
    const count = (teamId: string): number => people.filter((p) => p.teamId === teamId).length;
    expect(people.length).toBe(SAMPLE_MAX_PEOPLE);
    expect(count('b')).toBe(4);
    // 15 of team a (the other team has only 4 people) plus the loader, who joins the first team.
    expect(count('a')).toBe(16);
  });

  it('each person has ONE team', () => {
    const people = selectSamplePeople([team('a', 6), team('b', 6)], 'loader');
    expect(new Set(idsOf(people)).size).toBe(people.length);
  });
});
