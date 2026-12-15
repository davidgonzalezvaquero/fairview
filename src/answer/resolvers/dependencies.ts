import { randomUUID } from 'node:crypto';
import { filterEvidenceByPeriod } from '../../evidence/domain/services/filterEvidenceByPeriod';
import { sqlEvidenceRepository } from '../../evidence/infrastructure/sqlEvidenceRepository';
import { sqlReviewRepository } from '../../review/infrastructure/sqlReviewRepository';
import { evidenceSources } from '../../rovo/infrastructure/evidenceSources';
import { participantNameReader } from '../infrastructure/participantNameReader';
import { sqlPendingWorkRepository } from '../infrastructure/sqlPendingWorkRepository';
import { sqlAnswerRepository } from '../infrastructure/sqlAnswerRepository';
import { sqlReviewerAssignmentRepository } from '../infrastructure/sqlReviewerAssignmentRepository';

/** Composition root shared by the answer resolvers. */
export const answerDependencies = {
  assignments: sqlReviewerAssignmentRepository,
  reviews: sqlReviewRepository,
  answers: sqlAnswerRepository,
  names: participantNameReader,
  pendingWork: sqlPendingWorkRepository,
  evidence: sqlEvidenceRepository,
  sources: evidenceSources,
  filterByPeriod: filterEvidenceByPeriod,
  ids: { newId: (): string => randomUUID() },
  clock: { now: (): string => new Date().toISOString() },
};
