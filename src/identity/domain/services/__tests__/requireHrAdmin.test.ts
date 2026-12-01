import { isHrAdmin } from '../requireHrAdmin';

const admin = { accountId: 'acc-1', groups: ['administrators'], isJiraAdmin: true };

describe('isHrAdmin', () => {
  it('makes Jira administrators the HR admins while no group is configured', () => {
    expect(isHrAdmin(admin)).toBe(true);
    expect(isHrAdmin(admin, '  ')).toBe(true);
    expect(isHrAdmin({ accountId: 'acc-2', groups: ['administrators'] })).toBe(false);
  });

  it('accepts the configured HR group', () => {
    expect(isHrAdmin({ accountId: 'acc-3', groups: ['people-ops'] }, 'people-ops')).toBe(true);
  });

  it('rejects everyone outside the configured group, Jira administrators included', () => {
    expect(isHrAdmin(admin, 'people-ops')).toBe(false);
  });
});
