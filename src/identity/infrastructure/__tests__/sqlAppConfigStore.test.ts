import { sqlAppConfigStore } from '../sqlAppConfigStore';

const mockPrepare = jest.fn();
const mockBindParams = jest.fn();
const mockExecute = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: { prepare: (query: string) => mockPrepare(query) },
}));

const rows = (value?: string) => ({ rows: value === undefined ? [] : [{ config_value: value }] });

describe('sqlAppConfigStore', () => {
  beforeEach(() => {
    mockPrepare.mockReset().mockReturnValue({ bindParams: mockBindParams });
    mockBindParams.mockReset().mockReturnValue({ execute: mockExecute });
    mockExecute.mockReset();
  });

  it('defaults to the Jira administrators option when nothing is stored', async () => {
    mockExecute.mockResolvedValue(rows());
    await expect(sqlAppConfigStore.getHrAccess()).resolves.toEqual({
      hrGroups: [],
      includeJiraAdmins: true,
    });
  });

  it('reads the new JSON format', async () => {
    mockExecute.mockResolvedValueOnce(
      rows(JSON.stringify({ hrGroups: ['a', 'b'], includeJiraAdmins: false })),
    );
    await expect(sqlAppConfigStore.getHrAccess()).resolves.toEqual({
      hrGroups: ['a', 'b'],
      includeJiraAdmins: false,
    });
    expect(mockBindParams).toHaveBeenCalledWith('hr-access');
  });

  it('reads the old single group as that group without the fixed option', async () => {
    mockExecute.mockResolvedValueOnce(rows()).mockResolvedValueOnce(rows('people-ops'));
    await expect(sqlAppConfigStore.getHrAccess()).resolves.toEqual({
      hrGroups: ['people-ops'],
      includeJiraAdmins: false,
    });
    expect(mockBindParams).toHaveBeenLastCalledWith('hr-group');
  });

  it('falls back to the old group when the new value is corrupt', async () => {
    mockExecute.mockResolvedValueOnce(rows('not json')).mockResolvedValueOnce(rows('legacy'));
    await expect(sqlAppConfigStore.getHrAccess()).resolves.toEqual({
      hrGroups: ['legacy'],
      includeJiraAdmins: false,
    });
  });

  it('writes the new key, inserting when there is nothing to update', async () => {
    mockExecute
      .mockResolvedValueOnce({ rows: { affectedRows: 0 } })
      .mockResolvedValueOnce({ rows: { affectedRows: 1 } });
    await sqlAppConfigStore.setHrAccess({ hrGroups: ['a'], includeJiraAdmins: true });
    const json = JSON.stringify({ hrGroups: ['a'], includeJiraAdmins: true });
    expect(mockBindParams).toHaveBeenNthCalledWith(1, json, 'hr-access');
    expect(mockBindParams).toHaveBeenNthCalledWith(2, 'hr-access', json);
  });
});
