import { appRedactionNameReader } from '../appRedactionNameReader';

const mockRequestJira = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: {
    asApp: () => ({ requestJira: mockRequestJira }),
    asUser: () => {
      throw new Error('The consumer has no user');
    },
  },
  route: (strings: TemplateStringsArray) => strings.join(''),
}));

const users = (values: unknown[]): unknown => ({ ok: true, json: async () => ({ values }) });

describe('appRedactionNameReader', () => {
  beforeEach(() => mockRequestJira.mockReset());

  it('returns every name, read as the app', async () => {
    mockRequestJira.mockResolvedValue(
      users([
        { accountId: 'u1', displayName: 'Ana' },
        { accountId: 'u2', displayName: 'Ben' },
      ]),
    );

    await expect(appRedactionNameReader.listRedactionNames(['u1', 'u2', 'u1'])).resolves.toEqual([
      'Ana',
      'Ben',
    ]);
  });

  it('rejects when one name is missing, without naming anyone', async () => {
    mockRequestJira.mockResolvedValue(users([{ accountId: 'u1', displayName: 'Ana' }]));

    await expect(appRedactionNameReader.listRedactionNames(['u1', 'u2'])).rejects.toThrow(
      /^Not every participant has a visible name$/,
    );
  });
});
