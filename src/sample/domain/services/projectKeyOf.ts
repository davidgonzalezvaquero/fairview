const ISSUE_KEY = /^([A-Z][A-Z0-9_]*)-\d+$/;

/** Project key of a Jira issue key (`PAY-12` gives `PAY`), or undefined when it is not one. */
export const projectKeyOf = (externalId: string | undefined): string | undefined =>
  externalId === undefined ? undefined : ISSUE_KEY.exec(externalId)?.[1];
