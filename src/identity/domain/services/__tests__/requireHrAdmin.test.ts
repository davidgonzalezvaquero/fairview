import { isHrAdmin } from '../requireHrAdmin';

const admin = { accountId: 'acc-1', groups: ['administrators'], isJiraAdmin: true };
const member = { accountId: 'acc-3', groups: ['people-ops'] };
const plain = { accountId: 'acc-2', groups: ['administrators'] };

describe('isHrAdmin', () => {
  it('accepts Jira administrators when the fixed option is checked', () => {
    const access = { hrGroups: [], includeJiraAdmins: true };
    expect(isHrAdmin(admin, access)).toBe(true);
    expect(isHrAdmin(plain, access)).toBe(false);
  });

  it('rejects Jira administrators when only groups are checked and they are in none', () => {
    expect(isHrAdmin(admin, { hrGroups: ['people-ops'], includeJiraAdmins: false })).toBe(false);
  });

  it('accepts members of any checked group', () => {
    const access = { hrGroups: ['legal', 'people-ops'], includeJiraAdmins: false };
    expect(isHrAdmin(member, access)).toBe(true);
    expect(isHrAdmin(plain, access)).toBe(false);
  });

  it('accepts whoever meets any checked option when both kinds are checked', () => {
    const access = { hrGroups: ['people-ops'], includeJiraAdmins: true };
    expect(isHrAdmin(admin, access)).toBe(true);
    expect(isHrAdmin(member, access)).toBe(true);
    expect(isHrAdmin(plain, access)).toBe(false);
  });

  it('accepts nobody when nothing is checked', () => {
    expect(isHrAdmin(admin, { hrGroups: [], includeJiraAdmins: false })).toBe(false);
  });
});
