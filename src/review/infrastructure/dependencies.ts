import { randomUUID } from 'node:crypto';
import { sqlAssignmentRepository } from '../../assignment/infrastructure/sqlAssignmentRepository';
import { cryptoRandomSource } from '../../assignment/infrastructure/cryptoRandomSource';
import { createTeamworkGraphCollaboratorsGateway } from '../../assignment/infrastructure/collaboratorsGateway';
import { sha256PersonKeyProvider } from '../../insight/infrastructure/sha256PersonKeyProvider';
import { jiraUserNameReader } from '../../participant/infrastructure/jiraUserNameReader';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { SaveReviewDependencies } from '../domain/services/saveReviewWithPeople';
import type { SetParticipantManagerDependencies } from '../domain/services/setParticipantManager';
import { sqlReviewCompletionRepository } from './sqlReviewCompletionRepository';
import { createReviewPeopleRepository } from './sqlReviewPeopleRepository';
import { sqlReviewRepository } from './sqlReviewRepository';
import { createReviewViewBuilder } from './reviewViewBuilder';

const ids = { newId: () => randomUUID() };
const participants = sqlParticipantRepository;
const assignments = sqlAssignmentRepository;
const directory = teamworkGraphTeamDirectory;

export const reviewPeopleRepository = createReviewPeopleRepository({
  participants,
  assignments,
  names: jiraUserNameReader,
});

export const reviewViews = createReviewViewBuilder({
  reviews: sqlReviewRepository,
  completion: sqlReviewCompletionRepository,
  people: reviewPeopleRepository,
  keys: sha256PersonKeyProvider,
});

/** Per request: the collaborators cache holds what the current user can see. */
export const createSaveReviewDependencies = (): SaveReviewDependencies => ({
  reviews: sqlReviewRepository,
  ids,
  participants,
  directory,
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
