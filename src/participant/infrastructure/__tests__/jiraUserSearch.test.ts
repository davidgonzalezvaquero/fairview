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
});
