import type { MenuKey } from '@shared/types';

/** One URL per menu entry. The sidebar in `static/shell` links to these same paths. */
const SECTION_PATHS: Readonly<Record<MenuKey, string>> = {
  insights: '/insights',
  reviews: '/reviews',
  pendingReviews: '/pending-reviews',
  myResults: '/my-results',
  settings: '/settings',
};

export const REVIEWS_PATH = SECTION_PATHS.reviews;
export const INSIGHTS_PATH = SECTION_PATHS.insights;
export const PENDING_REVIEWS_PATH = SECTION_PATHS.pendingReviews;
export const MY_RESULTS_PATH = SECTION_PATHS.myResults;

/** The section of a path, or `undefined` for the root and for unknown paths. */
export const sectionOfPath = (pathname: string): MenuKey | undefined =>
  (Object.keys(SECTION_PATHS) as MenuKey[]).find((key) => {
    const path = SECTION_PATHS[key];
    return pathname === path || pathname.startsWith(`${path}/`);
  });
