import type { UserCandidateView } from '../../../shared/types';
import type { UserSearch } from '../ports';

/** A blank query returns nothing and never reaches Jira. */
export const searchUsers = async (
  query: string,
  dependencies: { readonly users: UserSearch },
): Promise<readonly UserCandidateView[]> => {
  const text = query.trim();
  if (text.length === 0) return [];
  const found = await dependencies.users.searchUsers(text);
  return found.map((user) => ({ accountId: user.accountId, displayName: user.displayName }));
};
