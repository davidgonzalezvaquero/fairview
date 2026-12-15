import Resolver from '@forge/resolver';
import { err } from '../../shared/result';
import type {
  DismissClosedNoticeRequest,
  DismissClosedNoticeResponse,
  Result,
} from '../../shared/types';
import { dismissClosedNotice } from '../domain/services/dismissClosedNotice';
import { answerDependencies } from './dependencies';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';

const resolver = new Resolver();

resolver.define<DismissClosedNoticeRequest, Result<DismissClosedNoticeResponse>>(
  'dismissClosedNotice',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      const result = await dismissClosedNotice(
        {
          actorAccountId: guard.value.accountId,
          reviewId: typeof payload.reviewId === 'string' ? payload.reviewId : '',
        },
        answerDependencies,
      );
      return logRejection('dismissClosedNotice', result);
    } catch (error) {
      logFailure('dismissClosedNotice', error);
      return err('INTERNAL_ERROR', 'Unable to save that you saw the notice');
    }
  },
);

export const handler = resolver.getDefinitions();
