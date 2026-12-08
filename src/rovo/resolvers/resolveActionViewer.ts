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

type ActorIdentity = Awaited<ReturnType<typeof jiraIdentityProvider.getCurrentIdentity>>;

/**
 * The actor comes from the invocation context, never from the inputs, and must be the user
 * the request runs as; if that cannot be read, or it is somebody else, access is denied.
 * TODO(D-08): `asUser` inside an action is unverified on the site (docs/DECISIONS.md).
 */
const confirmActor = async (
  context: ActionContext | undefined,
): Promise<ActorIdentity | undefined> => {
  const actorAccountId = context?.principal?.accountId ?? context?.accountId;
  if (typeof actorAccountId !== 'string' || !actorAccountId) return undefined;
  const identity = await jiraIdentityProvider.getCurrentIdentity();
  return identity.accountId === actorAccountId ? identity : undefined;
};

/** Confirmed accountId of the actor, for actions that only need who is asking. */
export const resolveActionActor = async (
  context: ActionContext | undefined,
  message: string,
): Promise<Result<string>> => {
  try {
    const identity = await confirmActor(context);
    return identity ? ok(identity.accountId) : err('FORBIDDEN', message);
  } catch (error) {
    logError('Rovo action permission check failed', error);
    return err('FORBIDDEN', message);
  }
};

/** Confirmed actor and whether they are an HR admin; their groups are read as that user. */
export const resolveActionViewer = async (
  context: ActionContext | undefined,
): Promise<Result<InsightViewer>> => {
  try {
    const identity = await confirmActor(context);
    if (!identity) return forbidden();
    const hrAccess = await sqlAppConfigStore.getHrAccess();
    return ok({ actorAccountId: identity.accountId, isHrAdmin: isHrAdmin(identity, hrAccess) });
  } catch (error) {
    logError('Rovo action permission check failed', error);
    return forbidden();
  }
};
