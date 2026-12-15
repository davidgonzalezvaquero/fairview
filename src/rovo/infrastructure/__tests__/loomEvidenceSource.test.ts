import type { EvidenceSearchQuery } from '../../../evidence/domain/ports';
import { loomEvidenceSource } from '../loomEvidenceSource';
import { evidenceSources } from '../evidenceSources';

const mockListNodes = jest.fn();

jest.mock('../../../shared/infrastructure/teamworkGraph', () => ({
  toUserAri: (accountId: string) => `ari:cloud:identity::user/${accountId}`,
  listNodes: (...args: unknown[]) => mockListNodes(...args),
}));

const ID = '1de523c6ab264c68b9b77f7899ae3e16';
const CREATED = 'atlassianUserCreatedLoomVideos';
const LINKED = 'atlassianUserLinkedLoomVideos';

const query: EvidenceSearchQuery = {
  subjectAccountId: 'subject-1',
  periodFrom: '2026-12-01',
  periodTo: '2026-12-31',
  limit: 50,
};

const video = (overrides: Record<string, unknown> = {}) => ({
  id: 'v1',
  name: 'Improve Communication with Bridge',
  description: 'd',
  createdAt: '2026-12-10T15:08:41.237Z',
  url: `https://www.loom.com/share/${ID}`,
  playableDuration: 56.039,
  archived: false,
  ...overrides,
});

const graph = (created: readonly unknown[], linked: readonly unknown[] = []) =>
  mockListNodes.mockImplementation(async (_query: string, _vars: unknown, field: string) =>
    field === CREATED ? created : linked,
  );

describe('loomEvidenceSource', () => {
  beforeEach(() => {
    jest.useFakeTimers().setSystemTime(new Date('2026-12-15T12:00:00Z'));
  });
  afterEach(() => jest.useRealTimers());

  it('is registered last among the evidence sources', () => {
    expect(evidenceSources[evidenceSources.length - 1]).toBe(loomEvidenceSource);
    expect(loomEvidenceSource.type).toBe('LOOM');
  });

  it('maps a video', async () => {
    graph([video()]);
    await expect(loomEvidenceSource.searchItems(query)).resolves.toEqual([
      {
        type: 'LOOM',
        externalId: ID,
        title: 'Improve Communication with Bridge',
        url: `https://www.loom.com/share/${ID}`,
        description: 'd',
        detail: '1 min · Dec 10',
        activityDates: ['2026-12-10T15:08:41.237Z'],
      },
    ]);
  });

  it('merges created and linked by video id', async () => {
    graph([video()], [video({ description: 'other' })]);
    await expect(loomEvidenceSource.searchItems(query)).resolves.toHaveLength(1);
  });

  it('drops archived videos and nodes without a name or url', async () => {
    graph([
      video({ id: 'a', archived: true, url: 'https://www.loom.com/share/aaa' }),
      video({ id: 'b', name: '', url: 'https://www.loom.com/share/bbb' }),
      video({ id: 'c', url: undefined }),
    ]);
    await expect(loomEvidenceSource.searchItems(query)).resolves.toEqual([]);
  });

  it('queries a window that covers the period', async () => {
    graph([]);
    await loomEvidenceSource.searchItems(query);
    const linkedCall = mockListNodes.mock.calls.find((call) => call[2] === LINKED);
    // 2026-12-01 → 2026-12-15 is 14 whole days
    expect(linkedCall?.[1]).toMatchObject({ since: 'P14D' });
  });

  it('uses at least one day for the window', async () => {
    graph([]);
    await loomEvidenceSource.searchItems({ ...query, periodFrom: '2026-12-15' });
    const linkedCall = mockListNodes.mock.calls.find((call) => call[2] === LINKED);
    expect(linkedCall?.[1]).toMatchObject({ since: 'P1D' });
  });

  it('findByUrl matches by video id', async () => {
    graph([video()]);
    const lookup = await loomEvidenceSource.findByUrl(
      `https://loom.com/share/${ID}?sid=zzz`,
      query,
    );
    expect(lookup).toMatchObject({
      kind: 'FOUND',
      candidate: { type: 'LOOM', url: `https://www.loom.com/share/${ID}` },
    });
    await expect(
      loomEvidenceSource.findByUrl('https://www.loom.com/share/otherid', query),
    ).resolves.toEqual({ kind: 'NOT_RECOGNISED' });
    await expect(
      loomEvidenceSource.findByUrl('https://example.com/share/' + ID, query),
    ).resolves.toEqual({ kind: 'NOT_RECOGNISED' });
  });

  it('propagates a graph failure', async () => {
    mockListNodes.mockRejectedValue(new Error('No Loom workspace for site data'));
    await expect(loomEvidenceSource.searchItems(query)).rejects.toThrow();
  });
});
