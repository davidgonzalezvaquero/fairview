import { jiraUserSearch } from '../jiraUserSearch';

const mockRequestJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: { asUser: () => ({ requestJira: mockRequestJira }) },
  route: (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce(
      (out, part, index) => `${out}${part}${index < values.length ? String(values[index]) : ''}`,
      '',
    ),
}));

describe('jiraUserSearch', () => {
  beforeEach(() => mockRequestJira.mockReset());

  it('keeps only active Atlassian accounts with a name, in Jira order', async () => {
    mockRequestJira.mockResolvedValue({
      ok: true,
      json: async () => [
        { accountId: 'u1', displayName: 'Ana', accountType: 'atlassian', active: true },
        { accountId: 'app', displayName: 'Bot', accountType: 'app', active: true },
        { accountId: 'u2', displayName: 'Ben', accountType: 'atlassian', active: false },
        { accountId: 'u3', displayName: ' ', accountType: 'atlassian', active: true },
        { accountId: 'u4', displayName: 'Cleo', accountType: 'atlassian', active: true },
      ],
    });

    const users = await jiraUserSearch.searchUsers('a b');

    expect(users).toEqual([
      { accountId: 'u1', displayName: 'Ana' },
      { accountId: 'u4', displayName: 'Cleo' },
    ]);
    expect(mockRequestJira.mock.calls[0][0]).toBe(
      '/rest/api/3/user/search?query=a+b&maxResults=20',
    );
  });

  it('fails with the status only when Jira refuses', async () => {
    mockRequestJira.mockResolvedValue({ ok: false, status: 500 });

    await expect(jiraUserSearch.searchUsers('ana')).rejects.toThrow(
      'Jira user search failed with status 500',
    );
  });

  it('lists the site page by page and stops at the last page', async () => {
    const full = Array.from({ length: 100 }, (_, index) => ({
      accountId: index === 0 ? 'u0' : `app-${index}`,
      displayName: index === 0 ? 'Ana' : 'Bot',
      accountType: index === 0 ? 'atlassian' : 'app',
      active: true,
    }));
    mockRequestJira
      .mockResolvedValueOnce({ ok: true, json: async () => full })
      .mockResolvedValueOnce({
        ok: true,
        json: async () => [
          { accountId: 'u1', displayName: 'Ben', accountType: 'atlassian', active: true },
        ],
      });

    const users = await jiraUserSearch.listUsers();

    expect(users).toEqual([
      { accountId: 'u0', displayName: 'Ana' },
      { accountId: 'u1', displayName: 'Ben' },
    ]);
    expect(mockRequestJira.mock.calls.map((call) => call[0])).toEqual([
      '/rest/api/3/users/search?startAt=0&maxResults=100',
      '/rest/api/3/users/search?startAt=100&maxResults=100',
    ]);
  });

  it('fails with the status only when Jira refuses the list', async () => {
    mockRequestJira.mockResolvedValue({ ok: false, status: 403 });

    await expect(jiraUserSearch.listUsers()).rejects.toThrow(
      'Jira user list failed with status 403',
    );
  });
});
