import { useEffect, useState } from 'react';
import type { NavigationPort } from '../ports/NavigationPort';

/**
 * Resolves the link ahead of the click: some browsers only let the clipboard be written
 * straight from the user gesture. Returns `undefined` while there is nothing to copy.
 */
export const useShareLink = (
  port: NavigationPort,
  path: string | undefined,
): (() => Promise<boolean>) | undefined => {
  const [link, setLink] = useState<{ readonly path: string; readonly url: string }>();

  useEffect(() => {
    let active = true;
    if (path) {
      void port.linkTo(path).then((url) => {
        if (active && url) setLink({ path, url });
      });
    }
    return () => {
      active = false;
    };
  }, [port, path]);

  if (!link || link.path !== path) return undefined;
  // Resolves to whether the link reached the clipboard, so the button never claims it did not.
  return async () => {
    try {
      await navigator.clipboard.writeText(link.url);
      return true;
    } catch (error) {
      console.warn('Link not copied', error);
      return false;
    }
  };
};
