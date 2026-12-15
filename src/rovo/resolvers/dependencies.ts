import { participantNameReader } from '../../answer/infrastructure/participantNameReader';
import { sqlReviewerAssignmentRepository } from '../../answer/infrastructure/sqlReviewerAssignmentRepository';
import { filterEvidenceByPeriod } from '../../evidence/domain/services/filterEvidenceByPeriod';
import { sqlReviewRepository } from '../../review/infrastructure/sqlReviewRepository';
import { logError } from '../../shared/logError';
import type { SuggestEvidenceDependencies } from '../domain/services/suggestEvidence';
import { evidenceSources } from '../infrastructure/evidenceSources';
import { forgeLlmRovoGateway } from '../infrastructure/forgeLlmRovoGateway';
import { sqlEvidenceCollectionCache } from '../infrastructure/sqlEvidenceCollectionCache';

/** Composition root shared by the evidence suggestion resolver and the Rovo action. */
export const suggestEvidenceDependencies: SuggestEvidenceDependencies = {
  assignments: sqlReviewerAssignmentRepository,
  reviews: sqlReviewRepository,
  names: participantNameReader,
  sources: evidenceSources,
  filterByPeriod: filterEvidenceByPeriod,
  rovo: forgeLlmRovoGateway,
  cache: sqlEvidenceCollectionCache,
  onFailure: (stage, error) => logError(`suggestEvidence ${stage} failed`, error),
};
