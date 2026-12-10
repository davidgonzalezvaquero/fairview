import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type { EmptyRequest, ListCompetenciesResponse, Result } from '../../shared/types';
import { listCompetencies } from '../domain/services/listCompetencies';
import { sqlCompetencyRepository } from '../infrastructure/sqlReviewRepository';

const resolver = new Resolver();

resolver.define<EmptyRequest, Result<ListCompetenciesResponse>>('listCompetencies', async () => {
  const guard = await guardHrAdmin();
  if (!guard.ok) {
    console.error('listCompetencies rejected', guard.error.code);
    return guard;
  }
  try {
    return ok(await listCompetencies({ competencies: sqlCompetencyRepository }));
  } catch (error) {
    logError('listCompetencies failed', error);
    return err('INTERNAL_ERROR', 'Unable to list competencies');
  }
});

export const handler = resolver.getDefinitions();
