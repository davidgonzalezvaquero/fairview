import type { Assignment, Participant, Review } from '../../../../shared/types';
import {
  setParticipantManager,
  type SetParticipantManagerDependencies,
} from '../setParticipantManager';

const review: Review = {
  id: 'review-1',
  name: 'Q1',
  status: 'DRAFT',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
};

const IDS = ['acc-a', 'acc-b', 'acc-c', 'acc-d'];
const keys = { keyFor: (_reviewId: string, accountId: string): string => `key-${accountId}` };

const peerOf = (revieweeId: string, reviewerId: string, removedAt?: string): Assignment => ({
  id: `${revieweeId}<-${reviewerId}`,
  reviewId: 'review-1',
  revieweeId,
  reviewerId,
  type: 'PEER',
  peerLabel: 'A',
  status: 'NOT_STARTED',
  removedAt,
});

interface Options {
  readonly status?: Review['status'] | null;
  readonly peers?: readonly Assignment[];
  readonly names?: ReadonlyMap<string, string>;
}

const setup = (options: Options = {}) => {
  const writes: string[] = [];
  let nextId = 0;
  let storedParticipants: readonly Participant[] = IDS.map((accountId) => ({
    reviewId: 'review-1',
    accountId,
    teamId: 'team-1',
  }));
  const stored =
    options.status === null ? null : { ...review, status: options.status ?? ('DRAFT' as const) };
  const dependencies: SetParticipantManagerDependencies = {
    reviews: { getReview: async () => stored },
    participants: {
      listParticipants: async () => storedParticipants,
      replaceParticipants: jest.fn(),
      setManager: jest.fn(async (_reviewId, accountId, managerAccountId) => {
        writes.push('manager');
        storedParticipants = storedParticipants.map((p) =>
          p.accountId === accountId ? { ...p, managerAccountId } : p,
        );
      }),
    },
    names: {
      listDisplayNames: async () =>
        options.names ?? new Map(IDS.map((accountId) => [accountId, `Name ${accountId}`])),
    },
    assignments: {
      listActivePeers: async () => (options.peers ?? []).filter((peer) => !peer.removedAt),
      replaceAssignments: jest.fn(async (_reviewId, assignments) => {
        writes.push(assignments.length === 0 ? 'clear' : 'assignments');
      }),
    },
    collaborators: { findCollaborators: jest.fn(async () => []) },
    ids: { newId: () => `id-${(nextId += 1)}` },
    random: { nextInt: () => 0 },
    keys,
  };
  return { dependencies, writes, getParticipants: () => storedParticipants };
};

const input = (managerAccountId: string | null, personKey = 'key-acc-a') => ({
  reviewId: 'review-1',
  personKey,
  managerAccountId,
});

describe('setParticipantManager', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it('rejects a person being their own manager', async () => {
    const { dependencies, writes } = setup();

    const result = await setParticipantManager(input('acc-a'), dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(writes).toEqual([]);
  });

  it.each(['OPEN', 'CLOSED'] as const)('rejects a %s review', async (status) => {
    const { dependencies, writes } = setup({ status });

    const result = await setParticipantManager(input('acc-b'), dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(writes).toEqual([]);
  });

  it('answers NOT_FOUND for an unknown review or person key', async () => {
    await expect(
      setParticipantManager(input('acc-b'), setup({ status: null }).dependencies),
    ).resolves.toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    await expect(
      setParticipantManager(input('acc-b', 'key-nobody'), setup().dependencies),
    ).resolves.toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });

  it('rejects a user without a visible name', async () => {
    const { dependencies, writes } = setup({ names: new Map() });

    const result = await setParticipantManager(input('acc-zzz'), dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(writes).toEqual([]);
  });

  it('keeps the assignments when the manager is not a peer of the person', async () => {
    const { dependencies, writes, getParticipants } = setup({ peers: [peerOf('acc-a', 'acc-c')] });

    const result = await setParticipantManager(input('acc-b'), dependencies);

    expect(result).toEqual({ ok: true, value: { recalculated: false } });
    expect(writes).toEqual(['manager']);
    expect(dependencies.assignments.replaceAssignments).not.toHaveBeenCalled();
    expect(dependencies.collaborators.findCollaborators).not.toHaveBeenCalled();
    expect(getParticipants().find((p) => p.accountId === 'acc-a')?.managerAccountId).toBe('acc-b');
  });

  it('recalculates every assignment when the manager is an active peer, and drops them as a peer', async () => {
    const { dependencies, writes } = setup({ peers: [peerOf('acc-a', 'acc-b')] });

    const result = await setParticipantManager(input('acc-b'), dependencies);

    expect(result).toEqual({ ok: true, value: { recalculated: true } });
    expect(writes).toEqual(['clear', 'manager', 'assignments']);
    const written = jest.mocked(dependencies.assignments.replaceAssignments).mock.calls[1]![1];
    expect(written.filter((a) => a.type === 'SELF')).toHaveLength(IDS.length);
    expect(
      written.some(
        (a) => a.type === 'PEER' && a.revieweeId === 'acc-a' && a.reviewerId === 'acc-b',
      ),
    ).toBe(false);
    // Self rows go last: they mark the set as complete.
    const types = written.map((a) => a.type);
    expect(types.lastIndexOf('PEER')).toBeLessThan(types.indexOf('SELF'));
  });

  it('does not count a removed peer as a peer', async () => {
    const { dependencies, writes } = setup({
      peers: [peerOf('acc-a', 'acc-b', '2027-01-02T00:00:00.000Z')],
    });

    const result = await setParticipantManager(input('acc-b'), dependencies);

    expect(result).toEqual({ ok: true, value: { recalculated: false } });
    expect(writes).toEqual(['manager']);
  });

  it('removes the manager without recalculating', async () => {
    const { dependencies, writes, getParticipants } = setup({ peers: [peerOf('acc-a', 'acc-b')] });

    const result = await setParticipantManager(input(null), dependencies);

    expect(result).toEqual({ ok: true, value: { recalculated: false } });
    expect(writes).toEqual(['manager']);
    expect(dependencies.participants.setManager).toHaveBeenCalledWith(
      'review-1',
      'acc-a',
      undefined,
    );
    expect(
      getParticipants().find((p) => p.accountId === 'acc-a')?.managerAccountId,
    ).toBeUndefined();
  });

  it('writes nothing when the collaboration signals fail', async () => {
    const { dependencies, writes, getParticipants } = setup({ peers: [peerOf('acc-a', 'acc-b')] });
    jest
      .mocked(dependencies.collaborators.findCollaborators)
      .mockRejectedValueOnce(new Error('Jira search failed with status 500'));

    const result = await setParticipantManager(input('acc-b'), dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(writes).toEqual([]);
    expect(
      getParticipants().find((p) => p.accountId === 'acc-a')?.managerAccountId,
    ).toBeUndefined();
  });
});
