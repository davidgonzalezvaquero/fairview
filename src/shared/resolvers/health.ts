import Resolver from '@forge/resolver';
import { err, ok } from '../result';
import type { HealthRequest, HealthResponse, Result } from '../types';

const resolver = new Resolver();

resolver.define<HealthRequest, Result<HealthResponse>>('health', async ({ payload }) => {
  try {
    return ok({ status: 'ok', ...(payload.ping ? { pong: payload.ping } : {}) });
  } catch (error) {
    console.error('health resolver failed', error);
    return err('INTERNAL_ERROR', 'Unable to check Fairview health');
  }
});

export const handler = resolver.getDefinitions();
