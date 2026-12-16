import { JiraUnavailableError, jiraIdentityProvider } from '../jiraIdentityProvider';

const mockRequestJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: { asUser: () => ({ requestJira: mockRequestJira }) },
  route: (strings: TemplateStringsArray, ...values: unknown[]) =>
    strings.reduce((text, part, index) => `${text}${part}${String(values[index] ?? '')}`, ''),
}));

const respond = (ok: boolean, body: unknown = {}, status = ok ? 200 : 500) => ({
  ok,
  status,
  json: async () => body,
});

const answers = (permissions: ReturnType<typeof respond>) =>
  mockRequestJira.mockImplementation(async (path: string) =>
    path.includes('/myself')
      ? respond(true, { accountId: 'acc-1', groups: { items: [{ name: 'people-ops' }] } })
      : permissions,
  );

describe('jiraIdentityProvider', () => {
  beforeEach(() => {
    mockRequestJira.mockReset();
    jest.spyOn(console, 'info').mockImplementation(() => undefined);
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('marks holders of the ADMINISTER permission as Jira administrators', async () => {
    answers(respond(true, { permissions: { ADMINISTER: { havePermission: true } } }));
    await expect(jiraIdentityProvider.getCurrentIdentity()).resolves.toEqual({
      accountId: 'acc-1',
      groups: ['people-ops'],
      isJiraAdmin: true,
    });
  });

  it('does not block the user, nor make them an administrator, when the lookup fails', async () => {
    answers(respond(false));
    await expect(jiraIdentityProvider.getCurrentIdentity()).resolves.toMatchObject({
      accountId: 'acc-1',
      isJiraAdmin: false,
    });
  });

  it('reports Jira as unavailable, with only the HTTP status, when /myself fails', async () => {
    mockRequestJira.mockImplementation(async () => respond(false, {}, 404));
    const failure = jiraIdentityProvider.getCurrentIdentity();
    await expect(failure).rejects.toBeInstanceOf(JiraUnavailableError);
    await expect(failure).rejects.toMatchObject({ code: 'JIRA_HTTP_404' });
  });

  it('reports Jira as unavailable when the request itself fails', async () => {
    mockRequestJira.mockImplementation(async (path: string) => {
      if (path.includes('/myself')) throw new Error('acc-1 site.atlassian.net');
      return respond(true, {});
    });
    await expect(jiraIdentityProvider.getCurrentIdentity()).rejects.toMatchObject({
      name: 'JiraUnavailableError',
      code: 'JIRA_REQUEST_FAILED',
    });
  });
});
