import { jiraUserNameReader } from '../jiraUserNameReader';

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

const page = (values: unknown[]): unknown => ({ ok: true, json: async () => ({ values }) });

describe('jiraUserNameReader', () => {
  beforeEach(() => mockRequestJira.mockReset());

  it('maps the returned users and skips those without a name', async () => {
    mockRequestJira.mockResolvedValue(
      page([{ accountId: 'u1', displayName: 'Lucía Pérez' }, { accountId: 'u2' }]),
    );

    const names = await jiraUserNameReader.listDisplayNames(['u1', 'u2', 'u1']);

    expect([...names]).toEqual([['u1', 'Lucía Pérez']]);
    expect(mockRequestJira).toHaveBeenCalledTimes(1);
    expect(mockRequestJira.mock.calls[0][0]).toBe(
      '/rest/api/3/user/bulk?accountId=u1&accountId=u2&maxResults=50',
    );
  });

  it('asks in pages of 50', async () => {
    mockRequestJira.mockResolvedValue(page([]));

    await jiraUserNameReader.listDisplayNames(Array.from({ length: 51 }, (_, i) => `u${i}`));

    expect(mockRequestJira).toHaveBeenCalledTimes(2);
  });

  it('does not call Jira without accounts', async () => {
    await expect(jiraUserNameReader.listDisplayNames([])).resolves.toEqual(new Map());
    expect(mockRequestJira).not.toHaveBeenCalled();
  });

  it('fails with the status only', async () => {
    mockRequestJira.mockResolvedValue({ ok: false, status: 403 });

    await expect(jiraUserNameReader.listDisplayNames(['secret-id'])).rejects.toThrow(
      'Jira user lookup failed with status 403',
    );
  });
});
