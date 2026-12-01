import Resolver from '@forge/resolver';
import { logRejection } from '../../answer/resolvers/logFailure';
import { assertNoPeerAuthorLeak } from '../../shared/anonymity';
import { logError } from '../../shared/logError';
import { err, ok } from '../../shared/result';
import type {
  ListTeamReviewsRequest,
  ListTeamReviewsResponse,
  Result,
} from '../../shared/types';
import { listTeamReviews } from '../domain/services/listTeamReviews';
import { sqlInsightReviewRepository } from '../infrastructure/sqlInsightReviewRepository';
import { guardInsightViewer } from './guardInsightViewer';

const NAME = 'listTeamReviews';
const resolver = new Resolver();

resolver.define<ListTeamReviewsRequest, Result<ListTeamReviewsResponse>>(NAME, async () => {
  const guard = await guardInsightViewer();
  if (!guard.ok) return logRejection(NAME, guard);
  try {
    const reviews = await listTeamReviews(
      { actorAccountId: guard.value.actorAccountId },
      { reviews: sqlInsightReviewRepository },
    );
    assertNoPeerAuthorLeak(reviews);
    return ok(reviews);
  } catch (error) {
    logError('listTeamReviews failed', error);
    return err('INTERNAL_ERROR', 'Unable to list the team reviews');
  }
});

export const handler = resolver.getDefinitions();
