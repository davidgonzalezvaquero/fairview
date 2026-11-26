import { isSiteAdmin } from '../requireSiteAdmin';

describe('isSiteAdmin', () => {
  it('allows only members of the site administrator group', () => {
    expect(isSiteAdmin({ accountId: 'acc-1', groups: ['administrators'] })).toBe(true);
    expect(isSiteAdmin({ accountId: 'acc-2', groups: ['custom-hr'] })).toBe(false);
    expect(isSiteAdmin({ accountId: 'acc-3', groups: [] })).toBe(false);
  });
});
