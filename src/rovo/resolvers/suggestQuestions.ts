import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { listCompetencies } from '../../review/domain/services/listCompetencies';
import { sqlCompetencyRepository } from '../../review/infrastructure/sqlReviewRepository';
import { err } from '../../shared/result';
import type { Result, SuggestQuestionsRequest, SuggestQuestionsResponse } from '../../shared/types';
import { suggestQuestions } from '../domain/services/suggestQuestions';
import { forgeLlmAuthoringGateway } from '../infrastructure/forgeLlmAuthoringGateway';

const resolver = new Resolver();

resolver.define<SuggestQuestionsRequest, Result<SuggestQuestionsResponse>>(
  'suggestQuestions',
  async ({ payload }) => {
    const guard = await guardHrAdmin();
    if (!guard.ok) return logRejection('suggestQuestions', guard);
    try {
      const { brief, changes, keep, count } = payload;
      const result = await suggestQuestions(
        { brief, changes, keep, count },
        {
          rovo: forgeLlmAuthoringGateway,
          listCompetencies: () => listCompetencies({ competencies: sqlCompetencyRepository }),
        },
      );
      // Rejection messages are fixed reasons (never request or model text).
      return logRejection('suggestQuestions', result);
    } catch (error) {
      // Only the error name and code are logged: request text and model output never are.
      logFailure('suggestQuestions', error);
      return err('INTERNAL_ERROR', 'Rovo unavailable');
    }
  },
);

export const handler = resolver.getDefinitions();
