import type Resolver from '@forge/resolver';
import { err } from '../shared/result';
import { handler as healthHandler } from '../shared/resolvers/health';
import { handler as getCurrentUserHandler } from '../identity/resolvers/getCurrentUser';
import { handler as setHrGroupHandler } from '../identity/resolvers/setHrGroup';

type DefinitionsHandler = ReturnType<Resolver['getDefinitions']>;

/**
 * Custom UI invokes the resolver function declared on its module, so every
 * use-case resolver is registered here. Each use case still owns its own
 * `resolver.getDefinitions()` and stays in its entity folder.
 */
const handlers: Readonly<Record<string, DefinitionsHandler>> = {
  health: healthHandler,
  getCurrentUser: getCurrentUserHandler,
  setHrGroup: setHrGroupHandler,
};

export const handler: DefinitionsHandler = async (request, backendPayload) => {
  const target = handlers[request.call.functionKey];
  if (!target) {
    return err('NOT_FOUND', `Unknown resolver: ${request.call.functionKey}`);
  }
  return target(request, backendPayload);
};
