import { guardHrAdmin } from '../../../identity/resolvers/guardHrAdmin';
import { err, ok } from '../../../shared/result';
import type { Review } from '../../../shared/types';
import { sqlReviewLaunchRepository } from '../../infrastructure/sqlReviewRepository';
import { handler } from '../launchReview';

jest.mock('../../../identity/resolvers/guardHrAdmin', () => ({ guardHrAdmin: jest.fn() }));
jest.mock('../../infrastructure/sqlReviewRepository', () => ({
  sqlReviewRepository: { listQuestions: async () => [] },
  sqlReviewLaunchRepository: { getReview: jest.fn(), markLaunched: jest.fn() },
}));
jest.mock('../../infrastructure/sqlReviewCountsRepository', () => ({
  sqlReviewCountsRepository: {
    countByReview: async () =>
      new Map([
        [
          'review-1',
          {
            peopleCount: 1,
            submittedSelf: 0,
            expectedSelf: 1,
            submittedPeers: 0,
            expectedPeers: 1,
          },
        ],
      ]),
  },
}));
jest.mock('../../../participant/infrastructure/sqlParticipantRepository', () => ({
  sqlParticipantRepository: {
    listParticipants: async () => [{ reviewId: 'review-1', accountId: 'acc-a', teamId: 'team-1' }],
  },
}));
jest.mock('../../../participant/infrastructure/teamworkGraphTeamDirectory', () => ({
  teamworkGraphTeamDirectory: {
    listManagers: async () => [],
  },
}));
jest.mock('../../../participant/infrastructure/jiraUserNameReader', () => ({
  jiraUserNameReader: {
    listDisplayNames: async () =>
      new Map([
        ['acc-a', 'Ana'],
        ['acc-peer', 'Bruno'],
      ]),
  },
}));
jest.mock('../../../participant/infrastructure/jiraUserProfileReader', () => ({
  jiraUserProfileReader: {
    listProfiles: async () =>
      new Map([
        ['acc-a', { displayName: 'Ana' }],
        ['acc-peer', { displayName: 'Bruno' }],
      ]),
  },
}));
jest.mock('../../../assignment/infrastructure/sqlAssignmentRepository', () => ({
  sqlAssignmentRepository: {
    listSelfRevieweeIds: async () => ['acc-a'],
    listSubmittedSelfRevieweeIds: async () => [],
    listSelfStatuses: async () => new Map(),
    listActivePeers: async () => [
      {
        id: 'as-1',
        reviewId: 'review-1',
        revieweeId: 'acc-a',
        reviewerId: 'acc-peer',
        type: 'PEER',
        peerLabel: 'A',
        reason: '2 shared work items',
        status: 'NOT_STARTED',
      },
    ],
  },
}));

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

const invoke = async (): Promise<unknown> =>
  handler({
    call: { functionKey: 'launchReview', payload: { reviewId: 'review-1' } },
    context: {},
  } as Parameters<typeof handler>[0]);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(guardHrAdmin).mockResolvedValue(ok({ accountId: 'acc-hr', groups: [] }));
  jest.mocked(sqlReviewLaunchRepository.getReview).mockResolvedValue(review);
  jest.mocked(sqlReviewLaunchRepository.markLaunched).mockResolvedValue(true);
});
afterEach(() => jest.restoreAllMocks());

describe('launchReview resolver', () => {
  it('denies a non HR admin without launching', async () => {
    jest
      .mocked(guardHrAdmin)
      .mockResolvedValue(err('FORBIDDEN', 'Only HR admins can manage reviews'));

    await expect(invoke()).resolves.toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlReviewLaunchRepository.markLaunched).not.toHaveBeenCalled();
  });

  it('returns the Open review detail with peer counts only', async () => {
    const result = await invoke();

    expect(result).toMatchObject({
      ok: true,
      value: {
        status: 'OPEN',
        people: [{ displayName: 'Ana', peers: [], peerCount: 1, hasFewPeers: true }],
      },
    });
    expect(JSON.stringify(result)).not.toMatch(
      /acc-peer|reviewerId|accountId|assignmentId|as-1|Bruno|Peer [ABC]|shared work/i,
    );
    // Below 3 peers the progress is left out (D-03); `peopleSummary.peerReviews` stays.
    const { value } = result as { value: { people: readonly object[] } };
    expect(value.people[0]).not.toHaveProperty('peerReviews');
  });

  it('returns err instead of throwing when an adapter fails', async () => {
    jest.mocked(sqlReviewLaunchRepository.markLaunched).mockRejectedValue(new Error('SQL failed'));

    await expect(invoke()).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });
});
