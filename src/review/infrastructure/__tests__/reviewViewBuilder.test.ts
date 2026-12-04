import type { Assignment, Review, ReviewStatus } from '../../../shared/types';
import type { ReviewPeopleRepository } from '../../domain/ports';
import { createReviewPeopleRepository } from '../sqlReviewPeopleRepository';
import { createReviewViewBuilder } from '../reviewViewBuilder';

const peer: Assignment = {
  id: 'assignment-1',
  reviewId: 'review-1',
  revieweeId: 'reviewee-account',
  reviewerId: 'reviewer-account',
  type: 'PEER',
  peerLabel: 'B',
  reason: '4 shared work items',
  status: 'NOT_STARTED',
};

const review = (status: ReviewStatus): Review => ({
  id: 'review-1',
  name: 'Q1',
  status,
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'hr-account',
});

const NAMES: Readonly<Record<string, string>> = {
  'reviewee-account': 'Lucía',
  'reviewer-account': 'Marta',
  'second-account': 'Álvaro',
  'manager-account': 'Nora',
};
const ALL_MEMBERS = Object.keys(NAMES);

const secondPeer: Assignment = {
  ...peer,
  id: 'assignment-2',
  reviewerId: 'second-account',
  peerLabel: 'A',
  reason: 'Same team',
  status: 'SUBMITTED',
};

const keys = {
  keyFor: (reviewId: string, accountId: string): string => `opaque-${reviewId}-${accountId.length}`,
};

const peopleWith = (
  members: readonly string[],
  managerAccountId?: string,
): ReviewPeopleRepository =>
  createReviewPeopleRepository({
    participants: {
      replaceParticipants: jest.fn(),
      setManager: jest.fn(),
      listParticipants: async () => [
        { reviewId: 'review-1', accountId: 'reviewee-account', teamId: 'team-1', managerAccountId },
      ],
    },
    assignments: {
      replaceAssignments: jest.fn(),
      listSelfRevieweeIds: jest.fn(),
      listSubmittedSelfRevieweeIds: async () => ['reviewee-account'],
      listSelfStatuses: async () => new Map([['reviewee-account', 'SUBMITTED' as const]]),
      findAssignment: jest.fn(),
      listActivePeers: async () => [peer, secondPeer],
      removePeer: jest.fn(),
    },
    profiles: {
      listProfiles: async () =>
        new Map(
          members.map((accountId) => [
            accountId,
            {
              displayName: NAMES[accountId] ?? '',
              avatarUrl: `https://avatar.example/photo-${members.indexOf(accountId)}`,
            },
          ]),
        ),
    },
  });

const noCounts = { countByReview: async () => new Map() };

const builder = createReviewViewBuilder({
  reviews: {
    listReviews: jest.fn(),
    getReview: jest.fn(),
    saveDraft: jest.fn(),
    listQuestions: async () => [],
  },
  counts: noCounts,
  people: peopleWith(ALL_MEMBERS),
  keys,
});

describe('review summary view', () => {
  it('reads the counts of every review in one call and keeps the order', async () => {
    const countByReview = jest.fn(
      async (ids: readonly string[]) =>
        new Map(
          ids.map((id) => [
            id,
            {
              peopleCount: 4,
              submittedSelf: 1,
              expectedSelf: 4,
              submittedPeers: 3,
              expectedPeers: 8,
            },
          ]),
        ),
    );
    const summaries = createReviewViewBuilder({
      reviews: {
        listReviews: jest.fn(),
        getReview: jest.fn(),
        saveDraft: jest.fn(),
        listQuestions: jest.fn(),
      },
      counts: { countByReview },
      people: peopleWith([]),
      keys,
    });
    const open = { ...review('OPEN'), id: 'review-2' };

    const result = await summaries.buildSummaries([review('DRAFT'), open]);

    expect(countByReview).toHaveBeenCalledTimes(1);
    expect(countByReview).toHaveBeenCalledWith(['review-1', 'review-2']);
    expect(result.map((item) => item.id)).toEqual(['review-1', 'review-2']);
    expect(result[1]).toMatchObject({
      peopleCount: 4,
      completion: {
        submitted: 4,
        expected: 12,
        submittedSelf: 1,
        expectedSelf: 4,
        submittedPeers: 3,
        expectedPeers: 8,
        percentage: 33,
      },
    });
    // Draft reviews show no percentage.
    expect(result[0]?.completion.percentage).toBeNull();
  });

  it('counts zero for a review the counts do not mention', async () => {
    const [summary] = await builder.buildSummaries([review('OPEN')]);

    expect(summary).toMatchObject({
      peopleCount: 0,
      completion: { expected: 0, percentage: null },
    });
  });

  it('reads nothing for an empty list', async () => {
    const countByReview = jest.fn();
    const summaries = createReviewViewBuilder({
      reviews: {
        listReviews: jest.fn(),
        getReview: jest.fn(),
        saveDraft: jest.fn(),
        listQuestions: jest.fn(),
      },
      counts: { countByReview },
      people: peopleWith([]),
      keys,
    });

    await expect(summaries.buildSummaries([])).resolves.toEqual([]);
    expect(countByReview).toHaveBeenCalledWith([]);
  });
});

describe('review detail view', () => {
  it('never exposes createdBy, which is an accountId', async () => {
    await expect(builder.buildDetail(review('DRAFT'))).resolves.not.toHaveProperty('createdBy');
    await expect(builder.buildSummaries([review('DRAFT')])).resolves.not.toContainEqual(
      expect.objectContaining({ createdBy: expect.anything() }),
    );
  });

  it('shows real names and reasons sorted by name, without labels, while Draft (D-12)', async () => {
    const view = await builder.buildDetail(review('DRAFT'));

    expect(view.people[0]?.peers).toEqual([
      { assignmentId: 'assignment-2', displayName: 'Álvaro', reason: 'Same team' },
      { assignmentId: 'assignment-1', displayName: 'Marta', reason: '4 shared work items' },
    ]);
    expect(view.people[0]).not.toHaveProperty('peerReviews');
    expect(view.people[0]).not.toHaveProperty('selfReviewSubmitted');
    expect(view.people[0]).not.toHaveProperty('selfReviewStatus');
    expect(view.people[0]).not.toHaveProperty('isComplete');
    expect(view.people[0]?.peerCount).toBe(2);
    expect(view.peopleSummary).toEqual({ users: 1, peerReviews: 2 });
    expect(JSON.stringify(view.people)).not.toMatch(/account|Peer [ABC]|peerLabel/i);
  });

  it.each<ReviewStatus>(['OPEN', 'CLOSED'])(
    'returns only the peer review counts when %s (D-12)',
    async (status) => {
      const view = await builder.buildDetail(review(status));

      expect(view.people[0]).toEqual({
        displayName: 'Lucía',
        avatarUrl: 'https://avatar.example/photo-0',
        peers: [],
        peerCount: 2,
        hasFewPeers: true,
        selfReviewSubmitted: true,
        selfReviewStatus: 'SUBMITTED',
        isComplete: false,
        peerReviews: { submitted: 1, expected: 2 },
      });
      expect(view.peopleSummary).toEqual({ users: 1, peerReviews: 2 });
      expect(JSON.stringify(view.people)).not.toMatch(
        /account|assignment-|Marta|Álvaro|Same team|shared work|Peer [ABC]/i,
      );
    },
  );

  it('fails instead of using the accountId when a participant name is missing', async () => {
    await expect(peopleWith([]).listPeople('review-1')).rejects.toThrow(
      'A participant has no visible name',
    );
  });

  it('fails instead of using the accountId when a peer name is missing', async () => {
    await expect(peopleWith(['reviewee-account']).listPeople('review-1')).rejects.toThrow(
      'A participant has no visible name',
    );
  });

  it('gives each person an opaque personKey, only while Draft', async () => {
    const draft = await builder.buildDetail(review('DRAFT'));
    const open = await builder.buildDetail(review('OPEN'));

    expect(draft.people[0]?.personKey).toBe('opaque-review-1-16');
    expect(open.people[0]).not.toHaveProperty('personKey');
  });

  it('shows the manager name and never the manager or person accountId in the view', async () => {
    const withManager = createReviewViewBuilder({
      reviews: {
        listReviews: jest.fn(),
        getReview: jest.fn(),
        saveDraft: jest.fn(),
        listQuestions: async () => [],
      },
      counts: noCounts,
      people: peopleWith(ALL_MEMBERS, 'manager-account'),
      keys: { keyFor: () => 'opaque-key' },
    });

    const view = await withManager.buildDetail(review('DRAFT'));

    expect(view.people[0]?.managerName).toBe('Nora');
    expect(JSON.stringify(view)).not.toMatch(/manager-account|reviewee-account|accountId/);
  });

  it('shows no manager, and no error, when the manager has no visible name', async () => {
    const people = peopleWith(
      ['reviewee-account', 'reviewer-account', 'second-account'],
      'ghost-account',
    );

    const listed = await people.listPeople('review-1');

    expect(listed[0]?.managerDisplayName).toBeUndefined();
  });
});
