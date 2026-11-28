import { participantNameReader } from '../participantNameReader';

const mockListParticipants = jest.fn();
const mockListTeamMembers = jest.fn();

jest.mock('../../../participant/infrastructure/sqlParticipantRepository', () => ({
  sqlParticipantRepository: {
    listParticipants: (reviewId: string) => mockListParticipants(reviewId),
  },
}));
jest.mock('../../../participant/infrastructure/teamworkGraphTeamDirectory', () => ({
  teamworkGraphTeamDirectory: {
    listTeamMembers: (teamIds: readonly string[]) => mockListTeamMembers(teamIds),
  },
}));

describe('participantNameReader', () => {
  it('names only the participants the directory returns', async () => {
    mockListParticipants.mockResolvedValue([
      { reviewId: 'r1', accountId: 'u1', teamId: 't1' },
      { reviewId: 'r1', accountId: 'u2', teamId: 't1' },
    ]);
    mockListTeamMembers.mockResolvedValue([
      { accountId: 'u1', displayName: 'Lucía Pérez', teamId: 't1' },
      { accountId: 'outsider', displayName: 'Someone Else', teamId: 't1' },
    ]);

    const names = await participantNameReader.listDisplayNames('r1');

    expect(mockListTeamMembers).toHaveBeenCalledWith(['t1']);
    expect([...names]).toEqual([['u1', 'Lucía Pérez']]);
  });

  it('does not query the directory for a review without participants', async () => {
    mockListParticipants.mockResolvedValue([]);

    await expect(participantNameReader.listDisplayNames('r1')).resolves.toEqual(new Map());
    expect(mockListTeamMembers).not.toHaveBeenCalled();
  });
});
