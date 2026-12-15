import { listNodes } from '../teamworkGraph';

const mockGraph = jest.fn();

jest.mock('@forge/api', () => ({
  __esModule: true,
  default: { asUser: () => ({ requestTeamworkGraph: mockGraph }) },
}));

const FIELD = 'someField';
const pageOf = (index: number, hasNext: boolean) => ({
  ok: true,
  status: 200,
  json: async () => ({
    data: {
      [FIELD]: {
        edges: [{ node: { n: index } }],
        pageInfo: { hasNextPage: hasNext, endCursor: String(index + 1) },
      },
    },
  }),
});

beforeEach(() => {
  mockGraph.mockReset();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
});
afterEach(() => jest.restoreAllMocks());

describe('listNodes', () => {
  it('stops at 10 pages and 5 seconds by default (suggest-evidence is unchanged)', async () => {
    mockGraph.mockImplementation(async () => pageOf(1, true));
    expect(await listNodes('q', {}, FIELD)).toHaveLength(10);
    expect(mockGraph).toHaveBeenCalledTimes(10);
  });

  it('accepts more pages when asked', async () => {
    let call = 0;
    mockGraph.mockImplementation(async () => pageOf(call, ++call < 12));
    expect(await listNodes('q', {}, FIELD, undefined, 12)).toHaveLength(12);
  });

  it('accepts its own time budget: stops paginating once it is spent and returns what it has', async () => {
    let now = 0;
    const clock = jest.spyOn(Date, 'now').mockImplementation(() => now);
    mockGraph.mockImplementation(async () => {
      now += 400;
      return pageOf(1, true);
    });
    expect(await listNodes('q', {}, FIELD, undefined, 12, 1_000)).toHaveLength(3);
    now = 0;
    mockGraph.mockClear();
    expect(await listNodes('q', {}, FIELD)).toHaveLength(10);
    clock.mockRestore();
  });

  describe('partial results', () => {
    const WORK = 'atlassianUserAssignedJiraWorkItems';
    const nullField = {
      message: 'The field at path /x/edges[1]/node was declared as a non null type',
      path: [WORK, 'edges', 1, 'node'],
      extensions: { classification: 'NullValueInNonNullableField' },
    };
    const reply = (body: unknown): Record<string, unknown> => ({
      ok: true,
      status: 200,
      json: async () => body,
    });

    it('keeps the good items and warns with the safe code only', async () => {
      mockGraph.mockResolvedValue(
        reply({
          data: { [WORK]: { edges: [{ node: { id: 'a' } }, { node: null }, null], pageInfo: {} } },
          errors: [nullField],
        }),
      );
      expect(await listNodes('q', {}, WORK)).toEqual([{ id: 'a' }]);
      expect(console.warn).toHaveBeenCalledWith(
        expect.stringMatching(
          /^Teamwork Graph partial result: TWG_atlassianUserAssignedJiraWorkItems_NullValue/,
        ),
      );
    });

    it('fails with the safe code when the errors leave no data', async () => {
      mockGraph.mockResolvedValue(reply({ data: { [WORK]: null }, errors: [nullField] }));
      await expect(listNodes('q', {}, WORK)).rejects.toMatchObject({
        code: expect.stringMatching(/^TWG_atlassianUserAssignedJiraWorkItems_NullValue/),
      });
    });
  });
});
