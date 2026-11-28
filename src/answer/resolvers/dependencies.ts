import { randomUUID } from 'node:crypto';
import { sqlReviewRepository } from '../../review/infrastructure/sqlReviewRepository';
import { participantNameReader } from '../infrastructure/participantNameReader';
import { sqlAnswerRepository } from '../infrastructure/sqlAnswerRepository';
import { sqlReviewerAssignmentRepository } from '../infrastructure/sqlReviewerAssignmentRepository';

/** Composition root shared by the answer resolvers. */
export const answerDependencies = {
  assignments: sqlReviewerAssignmentRepository,
  reviews: sqlReviewRepository,
  answers: sqlAnswerRepository,
  names: participantNameReader,
  ids: { newId: (): string => randomUUID() },
  clock: { now: (): string => new Date().toISOString() },
};
