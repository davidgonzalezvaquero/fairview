import { randomUUID } from 'node:crypto';
import { sqlAssignmentRepository } from '../../assignment/infrastructure/sqlAssignmentRepository';
import { cryptoRandomSource } from '../../assignment/infrastructure/cryptoRandomSource';
import { createTeamworkGraphCollaboratorsGateway } from '../../assignment/infrastructure/collaboratorsGateway';
import { jiraUserNameReader } from '../../participant/infrastructure/jiraUserNameReader';
import { sqlParticipantRepository } from '../../participant/infrastructure/sqlParticipantRepository';
import { teamworkGraphTeamDirectory } from '../../participant/infrastructure/teamworkGraphTeamDirectory';
import type { SaveReviewDependencies } from '../domain/services/saveReviewWithPeople';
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
  directory,
  names: jiraUserNameReader,
});

export const reviewViews = createReviewViewBuilder({
  reviews: sqlReviewRepository,
  completion: sqlReviewCompletionRepository,
  people: reviewPeopleRepository,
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
