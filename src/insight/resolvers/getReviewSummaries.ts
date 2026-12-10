import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err } from '../../shared/result';
import type {
  GetReviewSummariesRequest,
  GetReviewSummariesResponse,
  Result,
} from '../../shared/types';
import { getReviewSummaries } from '../domain/services/getReviewSummaries';
import { reviewSummaryDependencies } from './dependencies';
import { guardInsightViewer } from './guardInsightViewer';
import { parsePayload } from './parsePayload';

const NAME = 'getReviewSummaries';
const resolver = new Resolver();

/** Called apart from `getInsights`: the page shows its numbers while this one waits. */
resolver.define<GetReviewSummariesRequest, Result<GetReviewSummariesResponse>>(
  NAME,
  async ({ payload }) => {
    const guard = await guardInsightViewer();
    if (!guard.ok) return logRejection(NAME, guard);
    try {
      const input = parsePayload(payload, ['reviewId'], ['teamId', 'projectKey']);
      if (!input) return logRejection(NAME, err('VALIDATION_ERROR', 'Invalid request'));
      const result = await getReviewSummaries(
        { ...input, viewer: guard.value },
        reviewSummaryDependencies,
      );
      if (result.ok) assertNoPeerAuthorLeak(result.value);
      return logRejection(NAME, result);
    } catch (error) {
      logError('getReviewSummaries failed', error);
      return err('INTERNAL_ERROR', 'Unable to load summaries');
    }
  },
);

export const handler = resolver.getDefinitions();
