import { INSIGHTS_PATH, REVIEWS_PATH } from './sectionPaths';

/** `/reviews/<reviewId>`: the detail of one review. */
const PATTERN = /^\/reviews\/([^/]+)\/?$/;
/** `/insights/reviews/<reviewId>`: the insights of a review of the user's team. */
const TEAM_PATTERN = /^\/insights\/reviews\/([^/]+)\/?$/;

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
