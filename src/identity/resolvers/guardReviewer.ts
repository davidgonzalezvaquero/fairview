import { jiraIdentityProvider } from '../infrastructure/jiraIdentityProvider';
import { runMigrations } from '../../shared/infrastructure/sql/migration';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';
import { logFailure } from '../../shared/resolvers/logFailure';

export interface ReviewerActor {
  readonly accountId: string;
}

/**
 * Identifies the actor on the backend; the payload is never trusted for this.
 * Whether the assignment belongs to the actor is checked by each use case.
 */
export const guardReviewer = async (): Promise<Result<ReviewerActor>> => {
  try {
    await runMigrations();
    const { accountId } = await jiraIdentityProvider.getCurrentIdentity();
    return ok({ accountId });
  } catch (error) {
    logFailure('guardReviewer', error);
    return err('INTERNAL_ERROR', 'Unable to verify permissions');
  }
};
