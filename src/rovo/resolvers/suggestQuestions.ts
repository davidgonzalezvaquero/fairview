import Resolver from '@forge/resolver';
import { guardHrAdmin } from '../../identity/resolvers/guardHrAdmin';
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
    if (!guard.ok) {
      console.error('suggestQuestions rejected', guard.error.code);
      return guard;
    }
    try {
      const { brief, changes, keep, count } = payload;
      const result = await suggestQuestions(
        { brief, changes, keep, count },
        {
          rovo: forgeLlmAuthoringGateway,
          listCompetencies: () => listCompetencies({ competencies: sqlCompetencyRepository }),
        },
      );
      // The message is a fixed reason (never request or model text).
      if (!result.ok)
        console.error('suggestQuestions rejected', result.error.code, result.error.message);
      return result;
    } catch {
      // Fixed message: the request text and the model output never reach the logs.
      console.error('suggestQuestions failed', 'INTERNAL_ERROR');
      return err('INTERNAL_ERROR', 'Rovo unavailable');
    }
  },
);

export const handler = resolver.getDefinitions();
