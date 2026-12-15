import { view } from '@forge/bridge';
import type { MenuKey } from '@shared/types';
import { prefetchInvoke } from '../adapters/prefetchedInvoke';
import { DEFAULT_CROSS_PERIOD_FILTER } from '../features/crossPeriod/hooks/useCrossPeriodInsights';
import { sectionOfPath } from '../types/sectionPaths';

/**
 * The first calls of each list screen, with the exact payload the screen sends.
 * Detail paths (`/reviews/<id>`, …) are left alone: their calls depend on the id.
 */
const FIRST_CALLS: Partial<Record<MenuKey, ReadonlyArray<readonly [string, object]>>> = {
  insights: [
    ['getCrossPeriodInsights', DEFAULT_CROSS_PERIOD_FILTER],
    ['getCrossPeriodThemes', DEFAULT_CROSS_PERIOD_FILTER],
    ['listTeamReviews', {}],
  ],
  reviews: [['listReviews', {}]],
  pendingReviews: [['getMyAssignments', {}]],
  myResults: [['getMyResults', {}]],
};

/** The root opens Insights for those who have it (D-18), the most common entry. */
const sectionToPrefetch = (pathname: string): MenuKey | undefined => {
  const path = pathname.replace(/\/+$/, '');
  if (path === '') return 'insights';
  const section = sectionOfPath(path);
  // Only the list itself: one segment, such as `/reviews`.
  return section && /^\/[^/]+$/.test(path) ? section : undefined;
};

/**
 * Starts the current user and the screen's first calls at load, in parallel, instead of
 * one after the other once React has mounted. Any failure just leaves the normal path.
 */
export const prefetchEntry = (): void => {
  prefetchInvoke('getCurrentUser');
  view
    .createHistory()
    .then((history) => {
      const section = sectionToPrefetch(history.location.pathname);
      if (!section) return;
      FIRST_CALLS[section]?.forEach(([functionKey, payload]) =>
        prefetchInvoke(functionKey, payload),
      );
    })
    .catch(() => undefined);
};
