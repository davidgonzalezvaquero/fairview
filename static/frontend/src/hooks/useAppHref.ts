import { createContext, useContext, useEffect, useState } from 'react';
import type { NavigationPort } from '../ports/NavigationPort';

/** Turns an app path into a full site link, or `undefined` while unknown or without a host. */
export type AppHref = (path: string) => string | undefined;

const noHref: AppHref = () => undefined;

/**
 * Asks the host once for the app base, so lists can render real links (decision P-6): they open
 * in a new tab with Ctrl or middle click, while a plain click still moves inside the app.
 */
export const useAppHref = (port: NavigationPort): AppHref => {
  const [href, setHref] = useState<AppHref>(() => noHref);

  useEffect(() => {
    let active = true;
    void port.linkTo('').then((base) => {
      if (active && base) setHref(() => (path: string) => `${base}${path}`);
    });
    return () => {
      active = false;
    };
  }, [port]);

  return href;
};

const AppHrefContext = createContext<AppHref>(noHref);

/** Set once in `App`, so headers and breadcrumbs get real links without passing the port down. */
export const AppHrefProvider = AppHrefContext.Provider;

/** The app's link builder; `undefined` links until the host answers. */
export const useAppHrefContext = (): AppHref => useContext(AppHrefContext);
