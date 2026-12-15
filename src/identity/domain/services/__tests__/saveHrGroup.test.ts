import { saveHrGroup } from '../saveHrGroup';

const admin = { accountId: 'acc-1', groups: [], isJiraAdmin: true };

const dependencies = () => ({
  config: {
    getHrAccess: jest.fn(async () => ({ hrGroups: [], includeJiraAdmins: true })),
    setHrAccess: jest.fn(async () => undefined),
  },
  groups: { searchGroups: jest.fn(async () => ['people-ops', 'people-ops-leads', 'legal']) },
});

describe('saveHrGroup', () => {
  it('saves several existing groups plus the fixed option', async () => {
    const deps = dependencies();
    const expected = { hrGroups: ['people-ops', 'legal'], includeJiraAdmins: true };
    await expect(
      saveHrGroup(
        admin,
        { hrGroups: [' people-ops ', 'legal', 'legal'], includeJiraAdmins: true },
        deps,
      ),
    ).resolves.toEqual({ ok: true, value: expected });
    expect(deps.config.setHrAccess).toHaveBeenCalledWith(expected);
  });

  it('saves only the fixed option', async () => {
    const deps = dependencies();
    await expect(
      saveHrGroup(admin, { hrGroups: [], includeJiraAdmins: true }, deps),
    ).resolves.toEqual({ ok: true, value: { hrGroups: [], includeJiraAdmins: true } });
    expect(deps.groups.searchGroups).not.toHaveBeenCalled();
  });

  it('saves only groups', async () => {
    const deps = dependencies();
    await expect(
      saveHrGroup(admin, { hrGroups: ['legal'], includeJiraAdmins: false }, deps),
    ).resolves.toEqual({ ok: true, value: { hrGroups: ['legal'], includeJiraAdmins: false } });
  });

  it('rejects anyone who is not a Jira administrator, even an HR group member', async () => {
    const deps = dependencies();
    const hr = { accountId: 'acc-2', groups: ['people-ops'] };
    await expect(
      saveHrGroup(hr, { hrGroups: ['people-ops'], includeJiraAdmins: false }, deps),
    ).resolves.toMatchObject({ error: { code: 'FORBIDDEN' } });
    expect(deps.config.setHrAccess).not.toHaveBeenCalled();
  });

  it('rejects an empty selection', async () => {
    const deps = dependencies();
    await expect(
      saveHrGroup(admin, { hrGroups: ['  '], includeJiraAdmins: false }, deps),
    ).resolves.toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(deps.config.setHrAccess).not.toHaveBeenCalled();
  });

  it('rejects a group that does not exist, saving nothing', async () => {
    const deps = dependencies();
    await expect(
      saveHrGroup(admin, { hrGroups: ['legal', 'people'], includeJiraAdmins: true }, deps),
    ).resolves.toMatchObject({ error: { code: 'VALIDATION_ERROR' } });
    expect(deps.config.setHrAccess).not.toHaveBeenCalled();
  });

  it.each([
    undefined,
    {},
    { hrGroups: 'legal', includeJiraAdmins: true },
    { hrGroups: [42], includeJiraAdmins: true },
    { hrGroups: ['legal'] },
    { hrGroups: ['legal'], includeJiraAdmins: 'yes' },
  ])('does not save the malformed payload %p', async (payload) => {
    const deps = dependencies();
    await expect(saveHrGroup(admin, payload, deps)).resolves.toMatchObject({
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(deps.config.setHrAccess).not.toHaveBeenCalled();
  });
});
