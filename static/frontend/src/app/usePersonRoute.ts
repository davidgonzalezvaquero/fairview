import type { MenuKey } from '@shared/types';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigation } from '../hooks/useNavigation';
import type { NavigationLocation, NavigationPort } from '../ports/NavigationPort';
import { parsePersonRoute, toPersonPath, type PersonRoute } from '../types/personRoute';
import {
  parseAssessmentId,
  parseMyResultId,
  parseReviewId,
  parseTeamReviewId,
  toAssessmentPath,
  toMyResultPath,
  toReviewPath,
  toTeamReviewPath,
} from '../types/reviewRoute';
import {
  INSIGHTS_PATH,
  MY_RESULTS_PATH,
  PENDING_REVIEWS_PATH,
  REVIEWS_PATH,
} from '../types/sectionPaths';

export interface PersonRouteState {
  readonly isReady: boolean;
  readonly pathname: string;
  /** Grows each time a section is opened by a link: it must start from its first screen. */
  readonly visit: number;
  /** The person page on screen, if the URL points to one and the user may see Reviews. */
  readonly route?: PersonRoute;
  /** Where Reviews goes back to after leaving the person page. */
  readonly returnTo?: PersonRoute;
  readonly open: (route: PersonRoute) => void;
  /** Previous / next person: replaces the entry, so Back still returns to insights. */
  readonly show: (personKey: string) => void;
  readonly backToInsights: () => void;
  readonly backToReviews: () => void;
  /** The review detail on screen, if the URL points to one and the user may see Reviews. */
  readonly reviewId?: string;
  readonly openReview: (reviewId: string) => void;
  readonly openReviewList: () => void;
  /** The team review on screen (`/insights/reviews/<id>`), if the user may see Insights. */
  readonly teamReviewId?: string;
  readonly openTeamReview: (reviewId: string) => void;
  readonly openInsightsList: () => void;
  /** The form on screen (`/pending-reviews/<assignmentId>`). The backend checks it is the user's. */
  readonly assessmentId?: string;
  readonly openAssessment: (assignmentId: string) => void;
  readonly openPendingList: () => void;
  /** The result on screen (`/my-results/<reviewId>`). */
  readonly myResultId?: string;
  readonly openMyResult: (reviewId: string) => void;
  readonly openMyResultsList: () => void;
  /** The row a list should focus: the item the user just came back from. */
  readonly focusId?: string;
}

const FROM_INSIGHTS = { fromInsights: true } as const;
const FROM_PERSON = { fromPerson: true } as const;

const hasMark = (state: unknown, mark: 'fromInsights' | 'fromPerson'): boolean =>
  typeof state === 'object' && state !== null && mark in state;

const focusOf = (state: unknown): string | undefined => {
  if (typeof state !== 'object' || state === null || !('focusId' in state)) return undefined;
  return typeof state.focusId === 'string' ? state.focusId : undefined;
};

/** A link (sidebar included) rather than a way back from the person page. */
const isNewVisit = (location: NavigationLocation): boolean =>
  !location.isBack && !hasMark(location.state, 'fromPerson') && !parsePersonRoute(location);

export const usePersonRoute = (
  port: NavigationPort,
  menu: readonly MenuKey[],
): PersonRouteState => {
  const { navigation, location } = useNavigation(port);
  const canSeeReviews = menu.includes('reviews');
  const canSeeInsights = menu.includes('insights');
  // A person page needs the section its URL belongs to.
  const route = useMemo(() => {
    const parsed = location ? parsePersonRoute(location) : undefined;
    const isAllowed = parsed?.base === 'insights' ? canSeeInsights : canSeeReviews;
    return isAllowed ? parsed : undefined;
  }, [canSeeInsights, canSeeReviews, location]);
  const [returnTo, setReturnTo] = useState<PersonRoute | undefined>();
  const [visit, setVisit] = useState(0);
  const [seen, setSeen] = useState(location);
  // A navigation is on its way: the host may notify late, so a second click is ignored.
  const isMoving = useRef(false);

  // Adjusted during render so that the section never mounts with a stale `returnTo`.
  if (seen !== location) {
    setSeen(location);
    if (location && isNewVisit(location)) {
      setVisit(visit + 1);
      setReturnTo(undefined);
    }
  }

  useEffect(() => {
    isMoving.current = false;
  }, [location]);

  useEffect(() => {
    if (route) setReturnTo(route);
  }, [route]);

  const move = (go: () => void): void => {
    if (isMoving.current || !navigation) return;
    isMoving.current = true;
    go();
  };

  // Only an entry pushed from insights has insights behind it; otherwise Back could leave the app.
  const backToInsights = (): void =>
    move(() => {
      if (hasMark(navigation?.location().state, 'fromInsights')) navigation?.back();
      else if (route?.base === 'insights') {
        navigation?.replace(toTeamReviewPath(route.reviewId), FROM_PERSON);
      } else {
        navigation?.replace(route ? toReviewPath(route.reviewId) : REVIEWS_PATH, FROM_PERSON);
      }
    });

  const openReviewList = (): void => move(() => navigation?.push(REVIEWS_PATH));
  const backToRoot = (): void =>
    move(() => navigation?.push(route?.base === 'insights' ? INSIGHTS_PATH : REVIEWS_PATH));

  return {
    isReady: navigation !== undefined,
    pathname: location?.pathname ?? '/',
    visit,
    route,
    returnTo: route ?? returnTo,
    open: (next) => move(() => navigation?.push(toPersonPath(next), FROM_INSIGHTS)),
    show: (personKey) => {
      if (!route || !navigation) return;
      navigation.replace(toPersonPath({ ...route, personKey }), navigation.location().state);
    },
    backToInsights,
    // The new visit it opens forgets `returnTo`.
    backToReviews: backToRoot,
    reviewId: canSeeReviews && location ? parseReviewId(location.pathname) : undefined,
    openReview: (reviewId) => move(() => navigation?.push(toReviewPath(reviewId))),
    openReviewList,
    teamReviewId: canSeeInsights && location ? parseTeamReviewId(location.pathname) : undefined,
    openTeamReview: (reviewId) => move(() => navigation?.push(toTeamReviewPath(reviewId))),
    openInsightsList: () => move(() => navigation?.push(INSIGHTS_PATH)),
    assessmentId: location ? parseAssessmentId(location.pathname) : undefined,
    openAssessment: (assignmentId) => move(() => navigation?.push(toAssessmentPath(assignmentId))),
    openPendingList: () => move(() => navigation?.push(PENDING_REVIEWS_PATH)),
    myResultId: location ? parseMyResultId(location.pathname) : undefined,
    openMyResult: (reviewId) => move(() => navigation?.push(toMyResultPath(reviewId))),
    openMyResultsList: () => {
      const reviewId = location ? parseMyResultId(location.pathname) : undefined;
      move(() => navigation?.push(MY_RESULTS_PATH, reviewId ? { focusId: reviewId } : undefined));
    },
    focusId: focusOf(location?.state),
  };
};
