import { invoke } from '@forge/bridge';
import ForgeReconciler, { Frame } from '@forge/react';
import { Global, LinkMenuItem, Main, MenuSection, Sidebar } from '@forge/react/global';
import { useEffect, useState, type ReactElement } from 'react';
import type { CurrentUserView, MenuKey, Result } from '../../../src/shared/types';

/** Same waits as the app: the database may still be getting ready after an install. */
const RETRY_DELAYS_MS = [2000, 4000, 8000, 8000, 8000];

/** The backend decides the menu; until it answers, no entry is offered. */
const useMenu = (): readonly MenuKey[] => {
  const [menu, setMenu] = useState<readonly MenuKey[]>([]);

  useEffect(() => {
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const attempt = (index: number): void => {
      invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {})
        .then((response) => {
          if (!active) return;
          const result = 'body' in response ? response.body : response;
          if (result.ok) {
            setMenu(result.value.menu);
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
    return () => {
      active = false;
      if (timer) clearTimeout(timer);
    };
  }, []);

  return menu;
};

/** Native Atlassian navigation; the app itself runs in the Frame (global:ui is UI Kit only). */
const App = (): ReactElement => {
  const menu = useMenu();
  const items: ReactElement[] = [];

  if (menu.includes('insights')) {
    items.push(
      <LinkMenuItem key="insights" label="Insights" href="/insights" icon="chart-bar" />,
    );
  }
  if (menu.includes('reviews')) {
    items.push(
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
    items.push(
      <LinkMenuItem key="settings" label="Settings" href="/settings" icon="settings" />,
    );
  }
  
  if (menu.includes('myReviews')) {
    items.push(
      <MenuSection key="me" label="Me">
        <LinkMenuItem label="My reviews" href="/my-reviews" icon="person" />
      </MenuSection>,
    );
  }

  return (
    <Global>
      <Sidebar forYouMenuItem={false}>{items}</Sidebar>
      <Main>
        {/* A set height turns auto-resize off: the app fills the main area and scrolls inside. */}
        <Frame resource="fairview-ui" height="100%" />
      </Main>
    </Global>
  );
};

ForgeReconciler.render(<App />);
