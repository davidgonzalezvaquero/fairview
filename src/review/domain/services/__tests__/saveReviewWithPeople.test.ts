import type { Review } from '../../../../shared/types';
import type { SaveDraftReviewInput } from '../../ports';
import { saveReviewWithPeople, type SaveReviewDependencies } from '../saveReviewWithPeople';

const input: SaveDraftReviewInput = {
  actorAccountId: 'acc-hr',
  name: 'Q1 2027 Performance Review',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  questions: [{ title: 'Execution', competency: 'Execution' }],
};

const previous: Review = {
  ...input,
  id: 'review-1',
  periodFrom: '2026-10-01',
  status: 'DRAFT',
  createdBy: 'acc-hr',
};

const setup = (
  existing: Review | null = null,
  storedSelfIds: readonly string[] = ['acc-a', 'acc-b'],
): { dependencies: SaveReviewDependencies; writes: string[] } => {
  const writes: string[] = [];
  let selfIds = storedSelfIds;
  let storedReview = existing;
  let nextId = 0;
  const dependencies: SaveReviewDependencies = {
    reviews: {
      listReviews: async () => [],
      getReview: async () => storedReview,
      listQuestions: async () => [],
      saveDraft: jest.fn(async (review) => {
        writes.push('draft');
        storedReview = review;
        return review;
      }),
    },
    ids: { newId: () => `id-${(nextId += 1)}` },
    participants: {
      listParticipants: async () => [],
      setManager: async () => undefined,
      replaceParticipants: jest.fn(async () => {
        writes.push('participants');
      }),
    },
    directory: {
      listTeams: async () => [{ id: 'team-1', name: 'Atlas' }],
      listTeamMembers: async () => [
        { accountId: 'acc-a', displayName: 'Ana', teamId: 'team-1' },
        { accountId: 'acc-b', displayName: 'Ben', teamId: 'team-1' },
      ],
      listManagers: async () => [],
    },
    assignments: {
      replaceAssignments: jest.fn(async (_reviewId, assignments) => {
        writes.push(assignments.length === 0 ? 'clear' : 'assignments');
        selfIds = assignments
          .filter((assignment) => assignment.type === 'SELF')
          .map((assignment) => assignment.revieweeId);
      }),
      listSelfRevieweeIds: async () => selfIds,
      listSubmittedSelfRevieweeIds: async () => [],
      listSelfStatuses: async () => new Map(),
      findAssignment: async () => null,
      listActivePeers: async () => [],
      removePeer: async () => undefined,
    },
    collaborators: { findCollaborators: jest.fn(async () => []) },
    random: { nextInt: () => 0 },
  };
  return { dependencies, writes };
};

describe('saveReviewWithPeople', () => {
  beforeEach(() => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
  });
  afterEach(() => jest.restoreAllMocks());

  it.each([
    ['a new review', null],
    ['an edited Draft', previous],
  ])(
    'writes nothing when a signal source fails for %s, and a retry recalculates',
    async (_name, existing) => {
      const { dependencies, writes } = setup(existing);
      jest
        .mocked(dependencies.collaborators.findCollaborators)
        .mockRejectedValueOnce(new Error('Jira search failed with status 500'));
      const request = existing ? { ...input, id: existing.id } : input;

      const failed = await saveReviewWithPeople(request, dependencies);
      expect(failed).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
      expect(writes).toEqual([]);

      const retried = await saveReviewWithPeople(request, dependencies);
      expect(retried).toMatchObject({ ok: true, value: { recalculated: true } });
      expect(writes).toEqual(['clear', 'draft', 'participants', 'assignments']);
    },
  );

  it.each([
    [{ name: ' ', teamIds: [] }, 'Review name is required'],
    [{ teamIds: [] }, 'Select at least one team'],
  ])(
    'validates the form before reading teams (%o)',
    async (change, message) => {
      const { dependencies, writes } = setup();
      const listTeams = jest.spyOn(dependencies.directory, 'listTeams');

      const result = await saveReviewWithPeople({ ...input, ...change }, dependencies);

      expect(result).toEqual({ ok: false, error: { code: 'VALIDATION_ERROR', message } });
      expect(listTeams).not.toHaveBeenCalled();
      expect(writes).toEqual([]);
    },
  );

  it('leaves the assignments incomplete when writing them fails, so Launch refuses', async () => {
    const { dependencies } = setup(previous);
    const replace = jest.mocked(dependencies.assignments.replaceAssignments);
    const succeed = replace.getMockImplementation()!;
    replace.mockImplementationOnce(succeed).mockRejectedValueOnce(new Error('SQL failed'));

    await expect(saveReviewWithPeople({ ...input, id: previous.id }, dependencies)).rejects.toThrow(
      'SQL failed',
    );
    await expect(dependencies.assignments.listSelfRevieweeIds(previous.id)).resolves.toEqual([]);
  });

  it('clears the assignments before writing the Draft, so a Launch cannot land halfway', async () => {
    const { dependencies, writes } = setup(previous);

    await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

    expect(writes.indexOf('clear')).toBeLessThan(writes.indexOf('draft'));
    expect(writes.at(-1)).toBe('assignments');
  });

  it('reports a Launch that landed while the writes were running', async () => {
    const { dependencies } = setup(previous);
    dependencies.reviews.getReview = jest
      .fn()
      .mockResolvedValueOnce(previous)
      .mockResolvedValueOnce(previous)
      .mockResolvedValue({ ...previous, status: 'OPEN' });

    const result = await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

    expect(result).toEqual({
      ok: false,
      error: {
        code: 'VALIDATION_ERROR',
        message: 'The review was launched while saving, so your changes were not saved.',
      },
    });
  });

  const unchanged: Review = { ...previous, periodFrom: input.periodFrom };

  it.each(['assignments', 'draft'])(
    'recalculates when the old values are saved again after writing %s failed',
    async (step) => {
      const { dependencies } = setup(previous);
      if (step === 'draft') {
        jest.mocked(dependencies.reviews.saveDraft).mockRejectedValueOnce(new Error('SQL failed'));
      } else {
        const replace = jest.mocked(dependencies.assignments.replaceAssignments);
        const succeed = replace.getMockImplementation()!;
        replace.mockImplementationOnce(succeed).mockRejectedValueOnce(new Error('SQL failed'));
      }
      await expect(
        saveReviewWithPeople({ ...input, id: previous.id }, dependencies),
      ).rejects.toThrow('SQL failed');

      const retried = await saveReviewWithPeople(
        { ...input, id: previous.id, periodFrom: previous.periodFrom },
        dependencies,
      );

      expect(retried).toMatchObject({ ok: true, value: { recalculated: true } });
    },
  );

  it('recalculates an unchanged Draft with a participant without Self assignment', async () => {
    const { dependencies, writes } = setup(unchanged, ['acc-a']);

    await saveReviewWithPeople({ ...input, id: unchanged.id }, dependencies);

    expect(writes).toEqual(['clear', 'draft', 'participants', 'assignments']);
  });

  it('writes Self assignments after the peers', async () => {
    const { dependencies } = setup();

    await saveReviewWithPeople(input, dependencies);

    const written = jest.mocked(dependencies.assignments.replaceAssignments).mock.calls[1]![1];
    expect(written.map((assignment) => assignment.type)).toEqual(['PEER', 'PEER', 'SELF', 'SELF']);
  });

  it('writes nothing when the review is launched while it is being saved', async () => {
    const { dependencies, writes } = setup(previous);
    dependencies.reviews.getReview = jest
      .fn()
      .mockResolvedValueOnce(previous)
      .mockResolvedValue({ ...previous, status: 'OPEN' });

    const result = await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(writes).toEqual([]);
  });

  describe('managers chosen by hand (D-04)', () => {
    const stored = [
      { reviewId: 'review-1', accountId: 'acc-a', teamId: 'team-1', managerAccountId: 'acc-b' },
      { reviewId: 'review-1', accountId: 'acc-b', teamId: 'team-1' },
    ];

    it('keeps the stored manager of each member when saving a Draft again', async () => {
      const { dependencies } = setup(previous);
      dependencies.participants.listParticipants = async () => stored;

      await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

      const saved = jest.mocked(dependencies.participants.replaceParticipants).mock.calls[0]![1];
      expect(saved.map((p) => [p.accountId, p.managerAccountId])).toEqual([
        ['acc-a', 'acc-b'],
        ['acc-b', undefined],
      ]);
    });

    it('starts a new member without manager and does not read the directory for managers', async () => {
      const { dependencies } = setup(previous);
      dependencies.participants.listParticipants = async () => [stored[0]!];
      const listManagers = jest.fn(async () => []);
      dependencies.directory.listManagers = listManagers;

      await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

      const saved = jest.mocked(dependencies.participants.replaceParticipants).mock.calls[0]![1];
      expect(saved.find((p) => p.accountId === 'acc-b')?.managerAccountId).toBeUndefined();
      expect(listManagers).not.toHaveBeenCalled();
    });

    it('excludes the kept manager from the recalculated peers of that person', async () => {
      const { dependencies } = setup(previous);
      dependencies.participants.listParticipants = async () => stored;

      // The period changed, so the whole assignment is recalculated.
      await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

      const written = jest.mocked(dependencies.assignments.replaceAssignments).mock.calls[1]![1];
      expect(
        written.filter(
          (a) => a.type === 'PEER' && a.revieweeId === 'acc-a' && a.reviewerId === 'acc-b',
        ),
      ).toEqual([]);
    });
  });

  it('does not touch assignments when period and teams are unchanged', async () => {
    const { dependencies, writes } = setup(unchanged);

    await saveReviewWithPeople({ ...input, id: previous.id }, dependencies);

    expect(writes).toEqual(['draft', 'participants']);
  });
});
