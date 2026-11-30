import type { NavigationLocation } from '../ports/NavigationPort';

/** `/reviews/<reviewId>/people/<personKey>?team=<teamId>&project=<projectKey>`; nothing else. */
export interface PersonRoute {
  readonly reviewId: string;
  readonly personKey: string;
  readonly teamId?: string;
  readonly projectKey?: string;
}

const PATTERN = /^\/reviews\/([^/]+)\/people\/([^/]+)\/?$/;

export const toPersonPath = (route: PersonRoute): string => {
  const query = new URLSearchParams();
  if (route.teamId) query.set('team', route.teamId);
  if (route.projectKey) query.set('project', route.projectKey);
  const reviewId = encodeURIComponent(route.reviewId);
  const path = `/reviews/${reviewId}/people/${encodeURIComponent(route.personKey)}`;
  const search = query.toString();
  return search ? `${path}?${search}` : path;
};

export const parsePersonRoute = ({
  pathname,
  search,
}: NavigationLocation): PersonRoute | undefined => {
  const [, reviewId, personKey] = PATTERN.exec(pathname) ?? [];
  if (!reviewId || !personKey) return undefined;
  const query = new URLSearchParams(search);
  try {
    return {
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
