import { isHrAdmin } from '../requireHrAdmin';

describe('isHrAdmin', () => {
  it('accepts the default HR group', () => {
    expect(isHrAdmin({ accountId: 'acc-1', groups: ['administrators'] })).toBe(true);
  });

  it('accepts the configured HR group', () => {
    expect(isHrAdmin({ accountId: 'acc-2', groups: ['people-ops'] }, 'people-ops')).toBe(true);
  });

  it('rejects other users', () => {
    expect(isHrAdmin({ accountId: 'acc-3', groups: ['jira-software-users'] })).toBe(false);
  });
});
