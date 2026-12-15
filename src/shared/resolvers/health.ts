import Resolver from '@forge/resolver';
import { logError } from '../logError';
import { err, ok } from '../result';
import type { HealthRequest, HealthResponse, Result } from '../types';

const resolver = new Resolver();

resolver.define<HealthRequest, Result<HealthResponse>>('health', async ({ payload }) => {
  try {
    return ok({ status: 'ok', ...(payload.ping ? { pong: payload.ping } : {}) });
  } catch (error) {
    logError('health resolver failed', error);
    return err('INTERNAL_ERROR', 'Unable to check Fairview health');
  }
});

export const handler = resolver.getDefinitions();
