import { invoke } from '@forge/bridge';
import ForgeReconciler, { Frame } from '@forge/react';
import { Global, LinkMenuItem, Main, MenuSection, Sidebar } from '@forge/react/global';
import React, { useEffect, useState, type ReactElement } from 'react';
import type { CurrentUserView, MenuKey, Result } from '../../../src/shared/types';

/** The backend decides the menu; until it answers, no entry is offered. */
const useMenu = (): readonly MenuKey[] => {
  const [menu, setMenu] = useState<readonly MenuKey[]>([]);

  useEffect(() => {
    invoke<Record<string, never>, Result<CurrentUserView>>('getCurrentUser', {})
      .then((response) => {
        const result = 'body' in response ? response.body : response;
        if (result.ok) setMenu(result.value.menu);
        else console.error('Menu not available', result.error.code);
      })
      .catch((error: unknown) => console.error('Menu not available', error));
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
        label="Reviews"
        href="/reviews"
        activePath="/reviews/**"
        icon="clipboard"
      />,
    );
  }
  if (menu.includes('myReviews')) {
    items.push(
      <MenuSection key="me" label="Me">
        <LinkMenuItem label="My reviews" href="/my-reviews" icon="person" />
      </MenuSection>,
    );
  }

  if (menu.includes('settings')) {
    items.push(
      <LinkMenuItem key="settings" label="Settings" href="/settings" icon="settings" />,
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
