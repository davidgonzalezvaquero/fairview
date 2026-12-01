import { saveHrGroup } from '../saveHrGroup';

const admin = { accountId: 'acc-1', groups: [], isJiraAdmin: true };

const dependencies = () => ({
  config: {
    getHrGroup: jest.fn(async () => undefined),
    setHrGroup: jest.fn(async () => undefined),
  },
  groups: { searchGroups: jest.fn(async () => ['people-ops', 'people-ops-leads']) },
});

describe('saveHrGroup', () => {
  it('saves an existing group chosen by a Jira administrator', async () => {
    const deps = dependencies();
    await expect(saveHrGroup(admin, ' people-ops ', deps)).resolves.toEqual({
      ok: true,
      value: { hrGroup: 'people-ops' },
    });
    expect(deps.config.setHrGroup).toHaveBeenCalledWith('people-ops');
  });

  it('rejects anyone who is not a Jira administrator, even a member of the HR group', async () => {
    const deps = dependencies();
    const hr = { accountId: 'acc-2', groups: ['people-ops'] };
    await expect(saveHrGroup(hr, 'people-ops', deps)).resolves.toMatchObject({
      error: { code: 'FORBIDDEN' },
    });
    expect(deps.config.setHrGroup).not.toHaveBeenCalled();
  });

  it.each([undefined, '   ', 42, 'people'])('does not save %p', async (group) => {
    const deps = dependencies();
    await expect(saveHrGroup(admin, group, deps)).resolves.toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(deps.config.setHrGroup).not.toHaveBeenCalled();
  });
});
