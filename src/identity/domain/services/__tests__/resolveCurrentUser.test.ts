import type { AppConfigStore, ParticipantRoleRepository } from '../../ports';
import { resolveCurrentUser } from '../resolveCurrentUser';

const config = (
  hrGroups: readonly string[] = [],
  includeJiraAdmins = true,
): AppConfigStore => ({
  getHrAccess: async () => ({ hrGroups, includeJiraAdmins }),
  setHrAccess: async () => undefined,
});

const participants = (
  roles: readonly ('MANAGER' | 'PARTICIPANT')[] = [],
): ParticipantRoleRepository => ({
  findRoles: async () => roles,
});

describe('resolveCurrentUser', () => {
  it('makes Jira administrators HR admins when the fixed option is checked', async () => {
    const user = await resolveCurrentUser(
      { accountId: 'acc-1', groups: [], isJiraAdmin: true },
      { config: config(), participants: participants() },
    );

    expect(user.roles).toEqual(['HR_ADMIN', 'JIRA_ADMIN']);
    expect(user.menu).toEqual(['pendingReviews', 'myResults', 'insights', 'reviews', 'settings']);
  });

  it('uses the configured HR group', async () => {
    const user = await resolveCurrentUser(
      { accountId: 'acc-2', groups: ['custom-hr'] },
      { config: config(['custom-hr'], false), participants: participants(['PARTICIPANT']) },
    );

    expect(user.roles).toEqual(['HR_ADMIN', 'PARTICIPANT']);
    expect(user.menu).toContain('reviews');
  });

  it('does not make Jira administrators HR admins when only groups are checked', async () => {
    const user = await resolveCurrentUser(
      { accountId: 'acc-4', groups: [], isJiraAdmin: true },
      { config: config(['custom-hr'], false), participants: participants() },
    );

    expect(user.roles).toEqual(['JIRA_ADMIN']);
  });

  it('returns only participant sections for a plain participant', async () => {
    const user = await resolveCurrentUser(
      { accountId: 'acc-3', groups: [] },
      { config: config(), participants: participants(['PARTICIPANT']) },
    );

    expect(user.menu).toEqual(['pendingReviews', 'myResults']);
  });
});
