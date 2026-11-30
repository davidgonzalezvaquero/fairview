import { view } from '@forge/bridge';
import type { Navigation, NavigationLocation, NavigationPort } from '../ports/NavigationPort';
import { createMemoryNavigation } from './memoryNavigation';

/** The host may call back with `(location, action)` (history v4) or `{ location, action }` (v5). */
type HistoryUpdate =
  | (NavigationLocation & { readonly location?: undefined })
  | { readonly location: NavigationLocation; readonly action?: string };

const connectHost = async (): Promise<Navigation> => {
  const history = await view.createHistory();
  const listeners = new Set<(location: NavigationLocation) => void>();
  let current: NavigationLocation = history.location;

  // One host subscription for the whole app; components subscribe to the local set.
  const onChange = (update: HistoryUpdate, action?: string): void => {
    const { pathname, search, state } = update.location ?? update;
    const kind = update.location ? update.action : action;
    current = { pathname, search, state, isBack: kind === 'POP' };
    listeners.forEach((listener) => listener(current));
  };
  history.listen(onChange as unknown as Parameters<typeof history.listen>[0]);

  return {
    location: () => current,
    push: (path, state) => history.push(path, state),
    replace: (path, state) => history.replace(path, state),
    back: () => history.go(-1),
    listen: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

/** A host that never answers must not leave the app on its spinner. */
const HOST_TIMEOUT_MS = 2000;

const connectWithTimeout = (): Promise<Navigation> =>
  new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('createHistory timed out')), HOST_TIMEOUT_MS);
    connectHost()
      .then(resolve, reject)
      .finally(() => clearTimeout(timer));
  });

let connection: Promise<Navigation> | undefined;

export const forgeBridgeNavigation: NavigationPort = {
  connect: () => {
    connection ??= connectWithTimeout().catch((error: unknown) => {
      console.warn('Host history unavailable, using memory history', error);
      return createMemoryNavigation();
    });
    return connection;
  },
};
