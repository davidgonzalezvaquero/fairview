import { searchUsers } from '../searchUsers';

describe('searchUsers', () => {
  it('lists the first people of the site, sorted by name, for a blank query', async () => {
    const users = {
      searchUsers: jest.fn(),
      listUsers: jest.fn(async () => [
        { accountId: 'u2', displayName: 'Zoe' },
        { accountId: 'u1', displayName: 'Ana' },
      ]),
    };

    const found = await searchUsers('   ', { users });

    expect(found.map((user) => user.displayName)).toEqual(['Ana', 'Zoe']);
    expect(users.searchUsers).not.toHaveBeenCalled();
  });

  it('searches with the trimmed text and keeps the order Jira returned', async () => {
    const users = {
      listUsers: jest.fn(),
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
