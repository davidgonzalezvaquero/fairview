import Resolver from '@forge/resolver';
import { guardReviewer } from '../../identity/resolvers/guardReviewer';
import { logFailure, logRejection } from '../../shared/resolvers/logFailure';
import { err } from '../../shared/result';
import type {
  Result,
  SearchEvidenceRequest,
  SearchEvidenceResponse,
  SourcedEvidenceType,
} from '../../shared/types';
import { searchEvidence } from '../domain/services/searchEvidence';
import { suggestEvidenceDependencies } from './dependencies';

const resolver = new Resolver();

const SOURCED_TYPES: readonly string[] = ['JIRA', 'CONFLUENCE', 'BITBUCKET', 'GOAL', 'LOOM'];

const isTypeList = (value: unknown): value is readonly SourcedEvidenceType[] =>
  Array.isArray(value) &&
  value.length <= SOURCED_TYPES.length &&
  value.every((type) => SOURCED_TYPES.includes(type));

resolver.define<SearchEvidenceRequest, Result<SearchEvidenceResponse>>(
  'searchEvidence',
  async ({ payload }) => {
    const guard = await guardReviewer();
    if (!guard.ok) return guard;
    try {
      const { reviewId, assignmentId, questionId, text, types, offset } = payload;
      if (
        typeof reviewId !== 'string' ||
        typeof assignmentId !== 'string' ||
        typeof questionId !== 'string' ||
        typeof text !== 'string' ||
        (types !== undefined && !isTypeList(types)) ||
        (offset !== undefined && !(Number.isInteger(offset) && offset >= 0))
      ) {
        return logRejection('searchEvidence', err('VALIDATION_ERROR', 'Invalid request'));
      }
      // The text is never logged, here or in the use case.
      const result = await searchEvidence(
        {
          actorAccountId: guard.value.accountId,
          reviewId,
          assignmentId,
          questionId,
          text,
          types,
          offset,
        },
        suggestEvidenceDependencies,
      );
      return logRejection('searchEvidence', result);
    } catch (error) {
      logFailure('searchEvidence', error);
      return err('INTERNAL_ERROR', 'Unable to load evidence');
    }
  },
);

export const handler = resolver.getDefinitions();
