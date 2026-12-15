const ACCOUNT_ID = /^[A-Za-z0-9:_-]+$/;

/**
 * accountIds are inlined into CQL/JQL strings and ARIs, so anything unexpected is rejected.
 * The error carries a fixed message and code: the rejected value never reaches the logs (D-03).
 */
export const assertAccountId = (accountId: string): string => {
  if (!ACCOUNT_ID.test(accountId)) {
    throw Object.assign(new Error('Invalid account identifier'), { code: 'INVALID_ACCOUNT_ID' });
  }
  return accountId;
};
