import { REVIEWS_PATH } from './sectionPaths';

/** `/reviews/<reviewId>`: the detail of one review. */
const PATTERN = /^\/reviews\/([^/]+)\/?$/;

export const toReviewPath = (reviewId: string): string =>
  `${REVIEWS_PATH}/${encodeURIComponent(reviewId)}`;

export const parseReviewId = (pathname: string): string | undefined => {
  const [, reviewId] = PATTERN.exec(pathname) ?? [];
  if (!reviewId) return undefined;
  try {
    return decodeURIComponent(reviewId);
  } catch {
    // A malformed escape in a hand-written URL is not a review.
    return undefined;
  }
};
