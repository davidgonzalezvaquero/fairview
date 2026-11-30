import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '../hooks/useNavigation';
import type { NavigationPort } from '../ports/NavigationPort';
import { parsePersonRoute, toPersonPath, type PersonRoute } from '../types/personRoute';

export interface PersonRouteState {
  readonly isReady: boolean;
  /** The person page on screen, if the URL points to one and the user may see Reviews. */
  readonly route?: PersonRoute;
  /** Where Reviews goes back to after leaving the person page. */
  readonly returnTo?: PersonRoute;
  readonly open: (route: PersonRoute) => void;
  /** Previous / next person: replaces the entry, so Back still returns to insights. */
  readonly show: (personKey: string) => void;
  readonly backToInsights: () => void;
  readonly backToReviews: () => void;
  readonly reset: () => void;
}

const FROM_INSIGHTS = { fromInsights: true } as const;

const isFromInsights = (state: unknown): boolean =>
  typeof state === 'object' && state !== null && 'fromInsights' in state;

export const usePersonRoute = (port: NavigationPort, isAllowed: boolean): PersonRouteState => {
  const { navigation, location } = useNavigation(port);
  const route = useMemo(
    () => (isAllowed && location ? parsePersonRoute(location) : undefined),
    [isAllowed, location],
  );
  const [returnTo, setReturnTo] = useState<PersonRoute | undefined>();
  // A navigation is on its way: the host may notify late, so a second click is ignored.
  const isMoving = useRef(false);

  useEffect(() => {
    isMoving.current = false;
  }, [location]);

  const move = (go: () => void): void => {
    if (isMoving.current || !navigation) return;
    isMoving.current = true;
    go();
  };

  useEffect(() => {
    if (route) setReturnTo(route);
  }, [route]);

  // Only an entry pushed from insights has insights behind it; otherwise Back could leave the app.
  const backToInsights = (): void =>
    move(() => {
      if (isFromInsights(navigation?.location().state)) navigation?.back();
      else navigation?.replace('/');
    });

  return {
    isReady: navigation !== undefined,
    route,
    returnTo: route ?? returnTo,
    open: (next) => move(() => navigation?.push(toPersonPath(next), FROM_INSIGHTS)),
    show: (personKey) => {
      if (!route || !navigation) return;
      navigation.replace(toPersonPath({ ...route, personKey }), navigation.location().state);
    },
    backToInsights,
    backToReviews: () => {
      setReturnTo(undefined);
      backToInsights();
    },
    reset: () => {
      setReturnTo(undefined);
      if (navigation && navigation.location().pathname !== '/') {
        move(() => navigation.push('/'));
      }
    },
  };
};
