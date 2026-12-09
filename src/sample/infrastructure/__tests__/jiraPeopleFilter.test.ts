import { jiraPeopleFilter } from '../jiraPeopleFilter';

const mockJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  route: jest.requireActual('@forge/api').route,
  default: { asUser: () => ({ requestJira: mockJira }) },
}));

const reply = (values: readonly unknown[]) => ({
  ok: true,
  status: 200,
  json: async () => ({ values }),
});

beforeEach(() => mockJira.mockReset());

describe('jiraPeopleFilter', () => {
  it('drops accounts Jira reports as app or customer and keeps people and unknown accounts', async () => {
    mockJira.mockResolvedValue(
      reply([
        { accountId: 'p1', accountType: 'atlassian' },
        { accountId: 'bot', accountType: 'app' },
        { accountId: 'cust', accountType: 'customer' },
      ]),
    );
    const kept = await jiraPeopleFilter.keepPeople(['p1', 'bot', 'cust', 'missing']);
    expect([...kept].sort()).toEqual(['missing', 'p1']);
  });

  it('asks in bulk, 50 accounts per request, never one request per account', async () => {
    mockJira.mockResolvedValue(reply([]));
    const ids = Array.from({ length: 120 }, (_, i) => `u${i}`);
    await jiraPeopleFilter.keepPeople([...ids, 'u0']);
    expect(mockJira).toHaveBeenCalledTimes(3);
  });

  it('rejects with the status only, no account id', async () => {
    mockJira.mockResolvedValue({ ok: false, status: 503, json: async () => ({}) });
    const failure = await jiraPeopleFilter.keepPeople(['secret-id']).catch((e: Error) => e);
    expect((failure as Error).message).toBe('Jira user lookup failed with status 503');
  });
});
