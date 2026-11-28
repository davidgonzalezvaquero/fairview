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

const peopleWith = (members: readonly string[]): ReviewPeopleRepository =>
  createReviewPeopleRepository({
    participants: {
      replaceParticipants: jest.fn(),
      listParticipants: async () => [
        { reviewId: 'review-1', accountId: 'reviewee-account', teamId: 'team-1' },
      ],
    },
    assignments: {
      replaceAssignments: jest.fn(),
      listSelfRevieweeIds: jest.fn(),
      findAssignment: jest.fn(),
      listActivePeers: async () => [peer],
      removePeer: jest.fn(),
    },
    directory: {
      listTeamsForUser: jest.fn(),
      listTeamMembers: async () =>
        members.map((accountId) => ({ accountId, displayName: 'Lucía', teamId: 'team-1' })),
      listManagers: async () => [],
    },
  });

const builder = createReviewViewBuilder({
  reviews: {
    listReviews: jest.fn(),
    getReview: jest.fn(),
    saveDraft: jest.fn(),
    listQuestions: async () => [],
  },
  completion: {
    countSubmitted: async () => 0,
    countExpected: async () => 0,
    countSubmittedByType: async () => 0,
    countExpectedByType: async () => 0,
  },
  people: peopleWith(['reviewee-account']),
});

describe('review summary view', () => {
  it('counts people without needing the team directory', async () => {
    // No member names resolve here, which makes listPeople fail.
    const summaries = createReviewViewBuilder({
      reviews: {
        listReviews: jest.fn(),
        getReview: jest.fn(),
        saveDraft: jest.fn(),
        listQuestions: jest.fn(),
      },
      completion: {
        countSubmitted: async () => 0,
        countExpected: async () => 0,
        countSubmittedByType: async () => 0,
        countExpectedByType: async () => 0,
      },
      people: peopleWith([]),
    });

    await expect(summaries.buildSummary(review('DRAFT'))).resolves.toMatchObject({
      peopleCount: 1,
    });
  });
});

describe('review detail view', () => {
  it('shows the assignment reason while the review is Draft', async () => {
    const view = await builder.buildDetail(review('DRAFT'));

    expect(view.people[0]?.peers).toEqual([
      { assignmentId: 'assignment-1', displayName: 'Peer B', reason: '4 shared work items' },
    ]);
  });

  it.each<ReviewStatus>(['OPEN', 'CLOSED'])('hides the reason when %s (D-03)', async (status) => {
    const view = await builder.buildDetail(review(status));

    expect(view.people[0]?.peers).toEqual([
      { assignmentId: 'assignment-1', displayName: 'Peer B' },
    ]);
    expect(JSON.stringify(view.people)).not.toContain('account');
  });

  it('copies the reason to the internal peer assignments', async () => {
    const peers = await peopleWith(['reviewee-account']).listPeerAssignments('review-1');

    expect(peers[0]?.reason).toBe('4 shared work items');
  });

  it('fails instead of using the accountId when a name is missing', async () => {
    await expect(peopleWith([]).listPeople('review-1')).rejects.toThrow(
      'A participant has no visible name',
    );
  });
});
