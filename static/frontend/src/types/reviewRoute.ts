import { INSIGHTS_PATH, MY_RESULTS_PATH, PENDING_REVIEWS_PATH, REVIEWS_PATH } from './sectionPaths';

/** `/reviews/<reviewId>`: the detail of one review. */
const PATTERN = /^\/reviews\/([^/]+)\/?$/;
/** `/insights/reviews/<reviewId>`: the insights of a review of the user's team. */
const TEAM_PATTERN = /^\/insights\/reviews\/([^/]+)\/?$/;
/**
 * `/pending-reviews/<assignmentId>`: the reviewer's own form. The backend only opens it for the
 * reviewer it belongs to, so the link is useless to anyone else (D-03).
 */
const ASSESSMENT_PATTERN = /^\/pending-reviews\/([^/]+)\/?$/;
/** `/my-results/<reviewId>`: the person's own result in one closed review. */
const MY_RESULT_PATTERN = /^\/my-results\/([^/]+)\/?$/;

export const toAssessmentPath = (assignmentId: string): string =>
  `${PENDING_REVIEWS_PATH}/${encodeURIComponent(assignmentId)}`;

export const toMyResultPath = (reviewId: string): string =>
  `${MY_RESULTS_PATH}/${encodeURIComponent(reviewId)}`;

export const toReviewPath = (reviewId: string): string =>
  `${REVIEWS_PATH}/${encodeURIComponent(reviewId)}`;

export const toTeamReviewPath = (reviewId: string): string =>
  `${INSIGHTS_PATH}/reviews/${encodeURIComponent(reviewId)}`;

const parseId = (pattern: RegExp, pathname: string): string | undefined => {
  const [, reviewId] = pattern.exec(pathname) ?? [];
  if (!reviewId) return undefined;
  try {
    return decodeURIComponent(reviewId);
  } catch {
    // A malformed escape in a hand-written URL is not a review.
    return undefined;
  }
};

export const parseReviewId = (pathname: string): string | undefined => parseId(PATTERN, pathname);

export const parseTeamReviewId = (pathname: string): string | undefined =>
  parseId(TEAM_PATTERN, pathname);

export const parseAssessmentId = (pathname: string): string | undefined =>
  parseId(ASSESSMENT_PATTERN, pathname);

export const parseMyResultId = (pathname: string): string | undefined =>
  parseId(MY_RESULT_PATTERN, pathname);
