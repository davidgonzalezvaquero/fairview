import { sqlParticipantRoleRepository } from '../sqlParticipantRoleRepository';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

describe('sqlParticipantRoleRepository', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset();
  });

  it('gives MANAGER only for a manager of someone in a review that is not Draft', async () => {
    mockExecute
      .mockResolvedValueOnce({ rows: [] })
      .mockResolvedValueOnce({ rows: [{ marker: 1 }] });

    await expect(sqlParticipantRoleRepository.findRoles('acc-boss')).resolves.toEqual(['MANAGER']);

    const managerQuery = String(mockPrepare.mock.calls[1]?.[0]);
    expect(managerQuery).toMatch(/JOIN reviews r ON r\.id = p\.review_id/);
    expect(managerQuery).toMatch(/p\.manager_account_id = \? AND r\.status <> 'DRAFT'/);
  });

  it('gives no MANAGER role when the manager only appears in a Draft', async () => {
    // The SQL filters Drafts out, so the manager query returns no row.
    mockExecute.mockResolvedValue({ rows: [] });

    await expect(sqlParticipantRoleRepository.findRoles('acc-boss')).resolves.toEqual([]);
  });

  it('ignores sample reviews loaded by someone else for both roles', async () => {
    mockExecute.mockResolvedValue({ rows: [] });

    await sqlParticipantRoleRepository.findRoles('acc-member');

    for (const [query] of mockPrepare.mock.calls) {
      expect(String(query)).toMatch(/JOIN reviews r ON r.id = p.review_id/);
      expect(String(query)).toMatch(/(r.is_sample = 0 OR r.created_by = ?)/);
    }
    expect(mockBindParams).toHaveBeenCalledTimes(2);
    expect(mockBindParams).toHaveBeenNthCalledWith(1, 'acc-member', 'acc-member');
    expect(mockBindParams).toHaveBeenNthCalledWith(2, 'acc-member', 'acc-member');
  });
});
