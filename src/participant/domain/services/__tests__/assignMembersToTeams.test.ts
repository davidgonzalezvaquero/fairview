import type { TeamMemberEntry } from '../../ports';
import { assignMembersToTeams } from '../assignMembersToTeams';

const member = (accountId: string, teamId: string): TeamMemberEntry => ({
  accountId,
  displayName: accountId,
  teamId,
});

const teamOf = (result: readonly TeamMemberEntry[]): Record<string, string> =>
  Object.fromEntries(result.map((entry) => [entry.accountId, entry.teamId]));

describe('assignMembersToTeams', () => {
  it('keeps people of a single team where they are and ignores unselected teams', () => {
    const result = assignMembersToTeams(
      [member('a', 't1'), member('b', 't2'), member('c', 'other')],
      ['t1', 't2'],
    );
    expect(teamOf(result)).toEqual({ a: 't1', b: 't2' });
  });

  it('gives a shared person the same team whatever order the directory returns', () => {
    const rows = [member('s', 't1'), member('s', 't2'), member('a', 't1'), member('b', 't2')];
    const forward = assignMembersToTeams(rows, ['t1', 't2']);
    const backward = assignMembersToTeams([...rows].reverse(), ['t1', 't2']);
    expect(teamOf(forward)).toEqual(teamOf(backward));
    expect(forward).toHaveLength(3);
  });

  it('balances shared people towards the team with fewer people', () => {
    const rows = [
      member('a', 't1'),
      member('b', 't1'),
      member('c', 't2'),
      member('s', 't1'),
      member('s', 't2'),
    ];
    expect(teamOf(assignMembersToTeams(rows, ['t1', 't2'])).s).toBe('t2');
  });

  it('breaks a tie with the team that comes first in the selection', () => {
    const rows = [member('s', 't1'), member('s', 't2')];
    expect(teamOf(assignMembersToTeams(rows, ['t2', 't1'])).s).toBe('t2');
    expect(teamOf(assignMembersToTeams(rows, ['t1', 't2'])).s).toBe('t1');
  });

  it('spreads several shared people in accountId order', () => {
    const rows = ['z', 'y', 'x'].flatMap((id) => [member(id, 't1'), member(id, 't2')]);
    expect(teamOf(assignMembersToTeams(rows, ['t1', 't2']))).toEqual({ x: 't1', y: 't2', z: 't1' });
  });

  it('returns nobody when no selected team has members', () => {
    expect(assignMembersToTeams([member('a', 'other')], ['t1'])).toEqual([]);
  });
});
