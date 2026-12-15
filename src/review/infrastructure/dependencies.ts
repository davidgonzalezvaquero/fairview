import { randomUUID } from 'node:crypto';
import { sqlAssignmentRepository } from '../../assignment/infrastructure/sqlAssignmentRepository';
import { cryptoRandomSource } from '../../assignment/infrastructure/cryptoRandomSource';
import { createTeamworkGraphCollaboratorsGateway } from '../../assignment/infrastructure/collaboratorsGateway';
import { sha256PersonKeyProvider } from '../../insight/infrastructure/sha256PersonKeyProvider';
import { jiraUserNameReader } from '../../participant/infrastructure/jiraUserNameReader';
import { jiraUserProfileReader } from '../../participant/infrastructure/jiraUserProfileReader';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import { teamDirectoryFor } from '../../participant/infrastructure/viewerTeamCache';
import type { SaveReviewDependencies } from '../domain/services/saveReviewWithPeople';
import type { SetParticipantManagerDependencies } from '../domain/services/setParticipantManager';
import { sqlReviewCountsRepository } from './sqlReviewCountsRepository';
import { createReviewPeopleRepository } from './sqlReviewPeopleRepository';
import { sqlReviewRepository } from './sqlReviewRepository';
import { createReviewViewBuilder } from './reviewViewBuilder';

const ids = { newId: () => randomUUID() };
const participants = sqlParticipantRepository;
const assignments = sqlAssignmentRepository;

export const reviewPeopleRepository = createReviewPeopleRepository({
  participants,
  assignments,
  profiles: jiraUserProfileReader,
});

export const reviewViews = createReviewViewBuilder({
  reviews: sqlReviewRepository,
  counts: sqlReviewCountsRepository,
  people: reviewPeopleRepository,
  keys: sha256PersonKeyProvider,
});

/**
 * Per request: the collaborators cache holds what the current user can see. The team list
 * is cached for a few minutes per user (viewerTeamCache), so saving does not page it again.
 */
export const createSaveReviewDependencies = (actorAccountId: string): SaveReviewDependencies => ({
  reviews: sqlReviewRepository,
  ids,
  participants,
  directory: teamDirectoryFor(actorAccountId),
  assignments,
  collaborators: createTeamworkGraphCollaboratorsGateway(),
  random: cryptoRandomSource,
});

/** Per request, like the save: a recalculation reads collaboration signals. */
export const createSetManagerDependencies = (): SetParticipantManagerDependencies => ({
  reviews: sqlReviewRepository,
  participants,
  names: jiraUserNameReader,
  assignments,
  collaborators: createTeamworkGraphCollaboratorsGateway(),
  ids,
  random: cryptoRandomSource,
  keys: sha256PersonKeyProvider,
});
