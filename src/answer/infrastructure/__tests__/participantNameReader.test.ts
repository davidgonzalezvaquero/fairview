import { participantNameReader } from '../participantNameReader';

const mockListParticipants = jest.fn();
const mockListDisplayNames = jest.fn();

jest.mock('../../../participant/infrastructure/sqlParticipantRepository', () => ({
  sqlParticipantRepository: {
    listParticipants: (reviewId: string) => mockListParticipants(reviewId),
  },
}));
jest.mock('../../../participant/infrastructure/jiraUserNameReader', () => ({
  jiraUserNameReader: {
    listDisplayNames: (accountIds: readonly string[]) => mockListDisplayNames(accountIds),
  },
}));

describe('participantNameReader', () => {
  it('asks for the stored participants only, whatever their team is today', async () => {
    mockListParticipants.mockResolvedValue([
      { reviewId: 'r1', accountId: 'u1', teamId: 't1' },
      { reviewId: 'r1', accountId: 'u2', teamId: 't2' },
    ]);
    mockListDisplayNames.mockResolvedValue(new Map([['u1', 'Lucía Pérez']]));

    const names = await participantNameReader.listDisplayNames('r1');

    expect(mockListDisplayNames).toHaveBeenCalledWith(['u1', 'u2']);
    expect([...names]).toEqual([['u1', 'Lucía Pérez']]);
  });
});
