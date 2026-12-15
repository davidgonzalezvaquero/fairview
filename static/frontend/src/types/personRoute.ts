import type { NavigationLocation } from '../ports/NavigationPort';
import { INSIGHTS_PATH, REVIEWS_PATH } from './sectionPaths';

/** `reviews`: opened from a review of Reviews. `insights`: opened from a team review of Insights. */
export type PersonBase = 'reviews' | 'insights';

/**
 * `/reviews/<reviewId>/people/<personKey>` or `/insights/reviews/<reviewId>/people/<personKey>`,
 * each with `?team=<teamId>&project=<projectKey>`; nothing else.
 */
export interface PersonRoute {
  readonly base: PersonBase;
  readonly reviewId: string;
  readonly personKey: string;
  readonly teamId?: string;
  readonly projectKey?: string;
}

const PATTERN = /^(\/reviews|\/insights\/reviews)\/([^/]+)\/people\/([^/]+)\/?$/;

const PREFIX: Readonly<Record<PersonBase, string>> = {
  reviews: REVIEWS_PATH,
  insights: `${INSIGHTS_PATH}/reviews`,
};

export const toPersonPath = (route: PersonRoute): string => {
  const query = new URLSearchParams();
  if (route.teamId) query.set('team', route.teamId);
  if (route.projectKey) query.set('project', route.projectKey);
  const reviewId = encodeURIComponent(route.reviewId);
  const path = `${PREFIX[route.base]}/${reviewId}/people/${encodeURIComponent(route.personKey)}`;
  const search = query.toString();
  return search ? `${path}?${search}` : path;
};

export const parsePersonRoute = ({
  pathname,
  search,
}: NavigationLocation): PersonRoute | undefined => {
  const [, prefix, reviewId, personKey] = PATTERN.exec(pathname) ?? [];
  if (!prefix || !reviewId || !personKey) return undefined;
  const query = new URLSearchParams(search);
  try {
    return {
      base: prefix === PREFIX.insights ? 'insights' : 'reviews',
      reviewId: decodeURIComponent(reviewId),
      personKey: decodeURIComponent(personKey),
      teamId: query.get('team') ?? undefined,
      projectKey: query.get('project') ?? undefined,
    };
  } catch {
    // A malformed escape in a hand-written URL is not a person page.
    return undefined;
  }
};
