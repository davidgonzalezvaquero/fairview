import { events, invoke } from '@forge/bridge';
import ForgeReconciler, { Frame } from '@forge/react';
import { Global, LinkMenuItem, Main, MenuSection, MenuSpacer, Sidebar } from '@forge/react/global';
import { Fragment, useEffect, useState, type ReactElement } from 'react';
import type {
  CurrentUserView,
  MenuKey,
  PendingChangedEvent,
  Result,
} from '../../../src/shared/types';

/** Same waits as the app: the database may still be getting ready after an install. */
const RETRY_DELAYS_MS = [2000, 4000, 8000, 8000, 8000];

const PENDING_CHANGED: PendingChangedEvent = 'fairview:pending-changed';

interface MenuState {
  readonly menu: readonly MenuKey[];
  readonly pendingCount: number;
}

const EMPTY_MENU: MenuState = { menu: [], pendingCount: 0 };

/** The backend decides the menu; until it answers, no entry is offered. */
const useMenu = (): MenuState => {
  const [state, setState] = useState<MenuState>(EMPTY_MENU);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const attempt = (index: number): void => {
      invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {})
        .then((response) => {
          if (!active) return;
          const result = 'body' in response ? response.body : response;
          if (result.ok) {
            setState({ menu: result.value.menu, pendingCount: result.value.pendingCount ?? 0 });
            return;
          }
          const delay = RETRY_DELAYS_MS[index];
          if (result.error.code === 'NOT_READY' && delay !== undefined) {
            timer = setTimeout(() => attempt(index + 1), delay);
            return;
          }
          console.error('Menu not available', result.error.code);
        })
        .catch((error: unknown) => console.error('Menu not available', error));
    };

    attempt(0);
    // The app emits this after submitting, launching or closing, so the number stays current.
    // No retries on a refresh: the database is ready by then.
    const subscription = events.on(PENDING_CHANGED, () => attempt(RETRY_DELAYS_MS.length));
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
      void subscription.then((current) => current.unsubscribe());
    };
  }, []);

  return state;
};

/** Native Atlassian navigation; the app itself runs in the Frame (global:ui is UI Kit only). */
const App = (): ReactElement => {
  const { menu, pendingCount } = useMenu();
  const everyone: ReactElement[] = [];
  const admin: ReactElement[] = [];

  if (menu.includes('pendingReviews')) {
    // The UI Kit sidebar has no Badge: the number goes in the label, and only when above zero.
    const label = pendingCount > 0 ? `Pending reviews (${pendingCount})` : 'Pending reviews';
    everyone.push(
      <LinkMenuItem
        key="pendingReviews"
        label={label}
        href="/pending-reviews"
        activePath="/pending-reviews/**"
        icon="task"
      />,
    );
  }
  if (menu.includes('myResults')) {
    everyone.push(
      <LinkMenuItem key="myResults" label="My results" href="/my-results" icon="person" />,
    );
  }
  if (menu.includes('insights')) {
    admin.push(<LinkMenuItem key="insights" label="Insights" href="/insights" icon="chart-bar" />);
  }
  if (menu.includes('reviews')) {
    admin.push(
      <LinkMenuItem
        key="reviews"
        label="Performance reviews"
        href="/reviews"
        activePath="/reviews/**"
        icon="clipboard"
      />,
    );
  }
  if (menu.includes('settings')) {
    admin.push(<LinkMenuItem key="settings" label="Settings" href="/settings" icon="settings" />);
  }

  const sections: ReactElement[] = [];
  if (everyone.length > 0) sections.push(<MenuSection key="everyone">{everyone}</MenuSection>);
  if (admin.length > 0) {
    // The spacer takes no props, so a keyed Fragment carries the key.
    sections.push(
      <Fragment key="spacer">
        <MenuSpacer />
      </Fragment>,
      <MenuSection key="admin" label="Admin">
        {admin}
      </MenuSection>,
    );
  }

  return (
    <Global>
      <Sidebar forYouMenuItem={false}>{sections}</Sidebar>
      <Main>
        {/* A set height turns auto-resize off: the app fills the main area and scrolls inside. */}
        <Frame resource="fairview-ui" height="100%" />
      </Main>
    </Global>
  );
};

ForgeReconciler.render(<App />);
