import { randomUUID } from 'node:crypto';
import { createTeamworkGraphCollaboratorsGateway } from '../../assignment/infrastructure/collaboratorsGateway';
import { cryptoRandomSource } from '../../assignment/infrastructure/cryptoRandomSource';
import { filterEvidenceByPeriod } from '../../evidence/domain/services/filterEvidenceByPeriod';
import { enqueueReviewSummaries } from '../../insight/domain/services/enqueueReviewSummaries';
import { enqueueDependencies } from '../../insight/resolvers/dependencies';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { AddSampleDataDependencies } from '../domain/services/addSampleData';
import type { Clock } from '../../review/domain/ports';
import { peopleOnlyDirectory } from '../domain/services/peopleOnlyDirectory';
import { jiraPeopleFilter } from './jiraPeopleFilter';
import { sqlSampleDataRepository } from './sqlSampleDataRepository';
import { jiraActivityReader } from './jiraActivityReader';

/**
 * Composition root of the sample data use cases (D-07). Wires ports to adapters only.
 * Per request: the signals gateway keeps what the current user can see in the Teamwork Graph.
 */
const clock: Clock = { now: () => new Date().toISOString() };
const ids = { newId: () => randomUUID() };

/** What `addSampleData` needs plus the repository shared by status and remove. */
export type SampleDataDependencies = AddSampleDataDependencies;

export const createSampleDataDependencies = (): SampleDataDependencies => ({
  samples: sqlSampleDataRepository,
  /** Without apps and bots: only for sample data, the review wizard keeps the plain directory. */
  directory: peopleOnlyDirectory(teamworkGraphTeamDirectory, jiraPeopleFilter),
  collaborators: createTeamworkGraphCollaboratorsGateway(),
  /** Only Jira: no restricted page titles are stored (D-07). One JQL search for all people over the whole span. */
  reader: jiraActivityReader,
  filterByPeriod: filterEvidenceByPeriod,
  /** Same queue and dependencies as `closeReview`. */
  enqueueSummaries: (reviewId) => enqueueReviewSummaries(reviewId, enqueueDependencies),
  ids,
  random: cryptoRandomSource,
  clock,
});
