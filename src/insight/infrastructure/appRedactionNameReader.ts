import api from '@forge/api';
import { createUserNameReader } from '../../participant/infrastructure/jiraUserNameReader';
import type { RedactionNameReader } from '../domain/ports';

const reader = createUserNameReader(() => api.asApp());

/** Read as the app for the summary consumer (checked on david-dev, contracts/spike-d16.md). */
export const appRedactionNameReader: RedactionNameReader = {
  async listRedactionNames(accountIds) {
    const unique = Array.from(new Set(accountIds));
    const names = await reader.listDisplayNames(unique);
    const found = unique.flatMap((accountId) => names.get(accountId) ?? []);
    // No ids or names in the message (D-03).
    if (found.length !== unique.length) throw new Error('Not every participant has a visible name');
    return found;
  },
};
