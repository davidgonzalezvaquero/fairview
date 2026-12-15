import type Resolver from '@forge/resolver';
import { err } from '../shared/result';
import { handler as healthHandler } from '../shared/resolvers/health';
import { handler as getCurrentUserHandler } from '../identity/resolvers/getCurrentUser';
import { handler as setHrGroupHandler } from '../identity/resolvers/setHrGroup';
import { handler as getSettingsHandler } from '../identity/resolvers/getSettings';
import { handler as searchGroupsHandler } from '../identity/resolvers/searchGroups';
import { handler as listReviewsHandler } from '../review/resolvers/listReviews';
import { handler as getReviewHandler } from '../review/resolvers/getReview';
import { handler as saveDraftReviewHandler } from '../review/resolvers/saveDraftReview';
import { handler as listTeamsHandler } from '../review/resolvers/listTeams';
import { handler as listCompetenciesHandler } from '../review/resolvers/listCompetencies';
import { handler as setManagerHandler } from '../review/resolvers/setManager';
import { handler as searchUsersHandler } from '../participant/resolvers/searchUsers';
import { handler as listTeamReviewsHandler } from '../insight/resolvers/listTeamReviews';
import { handler as removePeerHandler } from '../review/resolvers/removePeer';
import { handler as launchReviewHandler } from '../review/resolvers/launchReview';
import { handler as deleteReviewHandler } from '../review/resolvers/deleteReview';
import { handler as getMyAssignmentsHandler } from '../answer/resolvers/getMyAssignments';
import { handler as dismissClosedNoticeHandler } from '../answer/resolvers/dismissClosedNotice';
import { handler as getAssessmentHandler } from '../answer/resolvers/getAssessment';
import { handler as saveAnswerHandler } from '../answer/resolvers/saveAnswer';
import { handler as submitAssignmentHandler } from '../answer/resolvers/submitAssignment';
import { handler as verifyEvidenceLinkHandler } from '../evidence/resolvers/verifyEvidenceLink';
import { handler as searchEvidenceHandler } from '../rovo/resolvers/searchEvidence';
import { handler as suggestEvidenceHandler } from '../rovo/resolvers/suggestEvidence';
import { handler as suggestQuestionsHandler } from '../rovo/resolvers/suggestQuestions';
import { handler as getInsightsHandler } from '../insight/resolvers/getInsights';
import { handler as getPersonAnswersHandler } from '../insight/resolvers/getPersonAnswers';
import { handler as getReviewThemesHandler } from '../insight/resolvers/getReviewThemes';
import { handler as closeReviewHandler } from '../insight/resolvers/closeReview';
import { handler as getCrossPeriodInsightsHandler } from '../insight/resolvers/getCrossPeriodInsights';
import { handler as getCrossPeriodThemesHandler } from '../insight/resolvers/getCrossPeriodThemes';
import { handler as getMyResultsHandler } from '../insight/resolvers/getMyResults';
import { handler as getMyResultDetailHandler } from '../insight/resolvers/getMyResultDetail';
import { handler as getSampleDataStatusHandler } from '../sample/resolvers/getSampleDataStatus';
import { handler as addSampleDataHandler } from '../sample/resolvers/addSampleData';
import { handler as removeSampleDataHandler } from '../sample/resolvers/removeSampleData';

type DefinitionsHandler = ReturnType<Resolver['getDefinitions']>;

/**
 * Custom UI invokes the resolver function declared on its module, so every
 * use-case resolver is registered here. Each use case still owns its own
 * `resolver.getDefinitions()` and stays in its entity folder.
 */
const handlers: Readonly<Record<string, DefinitionsHandler>> = {
  health: healthHandler,
  getCurrentUser: getCurrentUserHandler,
  setHrGroup: setHrGroupHandler,
  getSettings: getSettingsHandler,
  searchGroups: searchGroupsHandler,
  listReviews: listReviewsHandler,
  getReview: getReviewHandler,
  saveDraftReview: saveDraftReviewHandler,
  listTeams: listTeamsHandler,
  listCompetencies: listCompetenciesHandler,
  removePeer: removePeerHandler,
  setManager: setManagerHandler,
  searchUsers: searchUsersHandler,
  listTeamReviews: listTeamReviewsHandler,
  launchReview: launchReviewHandler,
  deleteReview: deleteReviewHandler,
  getMyAssignments: getMyAssignmentsHandler,
  dismissClosedNotice: dismissClosedNoticeHandler,
  getAssessment: getAssessmentHandler,
  saveAnswer: saveAnswerHandler,
  submitAssignment: submitAssignmentHandler,
  suggestEvidence: suggestEvidenceHandler,
  searchEvidence: searchEvidenceHandler,
  suggestQuestions: suggestQuestionsHandler,
  verifyEvidenceLink: verifyEvidenceLinkHandler,
  getInsights: getInsightsHandler,
  getPersonAnswers: getPersonAnswersHandler,
  getReviewThemes: getReviewThemesHandler,
  closeReview: closeReviewHandler,
  getCrossPeriodInsights: getCrossPeriodInsightsHandler,
  getCrossPeriodThemes: getCrossPeriodThemesHandler,
  getMyResults: getMyResultsHandler,
  getMyResultDetail: getMyResultDetailHandler,
  getSampleDataStatus: getSampleDataStatusHandler,
  addSampleData: addSampleDataHandler,
  removeSampleData: removeSampleDataHandler,
};

export const handler: DefinitionsHandler = async (request, backendPayload) => {
  const target = handlers[request.call.functionKey];
  if (!target) {
    return err('NOT_FOUND', `Unknown resolver: ${request.call.functionKey}`);
  }
  return target(request, backendPayload);
};
