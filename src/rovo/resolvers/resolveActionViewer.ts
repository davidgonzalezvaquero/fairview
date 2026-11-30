import { isHrAdmin } from '../../identity/domain/services/requireHrAdmin';
import { jiraIdentityProvider } from '../../identity/infrastructure/jiraIdentityProvider';
import { sqlAppConfigStore } from '../../identity/infrastructure/sqlAppConfigStore';
import type { InsightViewer } from '../../insight/domain/entities';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { Result } from '../../shared/types';

/** Set by the platform. TODO(D-08): the path is unverified on the site for actions. */
export interface ActionContext {
  readonly principal?: { readonly accountId?: unknown };
  readonly accountId?: unknown;
}

const forbidden = (): Result<InsightViewer> =>
  err('FORBIDDEN', 'You do not have access to these insights');

/**
 * The actor comes from the invocation context, never from the inputs. Their groups are read
 * as that user; if that is not possible, or it is somebody else, access is denied.
 * TODO(D-08): `asUser` inside an action is unverified on the site (docs/DECISIONS.md).
 */
export const resolveActionViewer = async (
  context: ActionContext | undefined,
): Promise<Result<InsightViewer>> => {
  const actorAccountId = context?.principal?.accountId ?? context?.accountId;
  if (typeof actorAccountId !== 'string' || !actorAccountId) return forbidden();
  try {
    const identity = await jiraIdentityProvider.getCurrentIdentity();
    if (identity.accountId !== actorAccountId) return forbidden();
    const hrGroup = await sqlAppConfigStore.getHrGroup();
    return ok({ actorAccountId, isHrAdmin: isHrAdmin(identity, hrGroup) });
  } catch (error) {
    logError('Rovo action permission check failed', error);
    return forbidden();
  }
};
