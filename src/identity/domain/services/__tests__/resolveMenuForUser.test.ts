import { resolveMenuForUser } from '../resolveMenuForUser';

describe('resolveMenuForUser', () => {
  it('shows every section to HR admins, with Admin after the entries for everyone', () => {
    expect(resolveMenuForUser(['HR_ADMIN'])).toEqual([
      'pendingReviews',
      'myResults',
      'insights',
      'reviews',
    ]);
  });

  it('hides Reviews from managers and participants', () => {
    expect(resolveMenuForUser(['MANAGER'])).toEqual(['pendingReviews', 'myResults', 'insights']);
    expect(resolveMenuForUser(['PARTICIPANT'])).toEqual(['pendingReviews', 'myResults']);
  });

  it('adds Settings for Jira administrators, HR admin or not', () => {
    expect(resolveMenuForUser(['HR_ADMIN', 'JIRA_ADMIN'])).toEqual([
      'pendingReviews',
      'myResults',
      'insights',
      'reviews',
      'settings',
    ]);
    expect(resolveMenuForUser(['JIRA_ADMIN'])).toEqual(['pendingReviews', 'myResults', 'settings']);
    expect(resolveMenuForUser(['HR_ADMIN'])).not.toContain('settings');
  });

  it('shows only Pending reviews and My results to users without a Fairview role', () => {
    expect(resolveMenuForUser([])).toEqual(['pendingReviews', 'myResults']);
  });

  it('does not leak an unauthorized section to a manager who is also a participant', () => {
    expect(resolveMenuForUser(['MANAGER', 'PARTICIPANT'])).not.toContain('reviews');
  });
});
