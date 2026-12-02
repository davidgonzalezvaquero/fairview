import type { UserCandidateView } from '../../../shared/types';
import type { UserSearch } from '../ports';

const byName = (left: UserCandidateView, right: UserCandidateView): number =>
  left.displayName.localeCompare(right.displayName);

/**
 * A blank query lists the first people of the site, sorted by name, so the picker shows
 * options before anything is typed. Any text searches Jira and keeps Jira's order.
 */
export const searchUsers = async (
  query: string,
  dependencies: { readonly users: UserSearch },
): Promise<readonly UserCandidateView[]> => {
  const text = query.trim();
  const found =
    text.length === 0
      ? [...(await dependencies.users.listUsers())].sort(byName)
      : await dependencies.users.searchUsers(text);
  return found.map((user) => ({ accountId: user.accountId, displayName: user.displayName }));
};
