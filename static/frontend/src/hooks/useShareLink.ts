import { useEffect, useState } from 'react';
import type { NavigationPort } from '../ports/NavigationPort';

/**
 * Resolves the link ahead of the click: some browsers only let the clipboard be written
 * straight from the user gesture. Returns `undefined` while there is nothing to copy.
 */
export const useShareLink = (
  port: NavigationPort,
  path: string | undefined,
): (() => void) | undefined => {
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
  return () => {
    void navigator.clipboard
      ?.writeText(link.url)
      .catch((error: unknown) => console.warn('Link not copied', error));
  };
};
