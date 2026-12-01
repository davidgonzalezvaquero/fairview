import { searchUsers } from '../searchUsers';

describe('searchUsers', () => {
  it('returns nothing and does not call Jira for a blank query', async () => {
    const users = { searchUsers: jest.fn(async () => [{ accountId: 'u1', displayName: 'Ana' }]) };

    await expect(searchUsers('   ', { users })).resolves.toEqual([]);
    expect(users.searchUsers).not.toHaveBeenCalled();
  });

  it('searches with the trimmed text and keeps the order Jira returned', async () => {
    const users = {
      searchUsers: jest.fn(async () => [
        { accountId: 'u2', displayName: 'Zoe' },
        { accountId: 'u1', displayName: 'Ana' },
      ]),
    };

    const found = await searchUsers('  an ', { users });

    expect(users.searchUsers).toHaveBeenCalledWith('an');
    expect(found.map((user) => user.displayName)).toEqual(['Zoe', 'Ana']);
  });
});
