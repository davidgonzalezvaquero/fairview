import { resolveMenuForUser } from '../resolveMenuForUser';

describe('resolveMenuForUser', () => {
  it('shows every section to HR admins', () => {
    expect(resolveMenuForUser(['HR_ADMIN'])).toEqual(['insights', 'reviews', 'myReviews']);
  });

  it('hides Reviews from managers and participants', () => {
    expect(resolveMenuForUser(['MANAGER'])).toEqual(['insights', 'myReviews']);
    expect(resolveMenuForUser(['PARTICIPANT'])).toEqual(['myReviews']);
  });

  it('shows only My reviews to users without a Fairview role', () => {
    expect(resolveMenuForUser([])).toEqual(['myReviews']);
  });

  it('does not leak an unauthorized section to a manager who is also a participant', () => {
    expect(resolveMenuForUser(['MANAGER', 'PARTICIPANT'])).not.toContain('reviews');
  });
});
