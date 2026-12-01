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

/** A host that is slow or never answers must not leave the app on its spinner. */
const HOST_TIMEOUT_MS = 2000;

/**
 * Starts in memory and moves to the host history if it answers later: the sidebar lives in
 * the host, so staying in memory would leave its links doing nothing.
 */
const createLateNavigation = (host: Promise<Navigation>): Navigation => {
  let target = createMemoryNavigation();
  const listeners = new Set<(location: NavigationLocation) => void>();
  const forward = (location: NavigationLocation): void =>
    listeners.forEach((listener) => listener(location));
  let unlisten = target.listen(forward);

  host
    .then((connected) => {
      unlisten();
      target = connected;
      unlisten = target.listen(forward);
      forward(target.location());
    })
    .catch((error: unknown) => console.warn('Host history unavailable', error));

  return {
    location: () => target.location(),
    push: (path, state) => target.push(path, state),
    replace: (path, state) => target.replace(path, state),
    back: () => target.back(),
    listen: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};

const connectWithTimeout = (): Promise<Navigation> => {
  const host = connectHost();
  return new Promise((resolve) => {
    const useFallback = (): void => resolve(createLateNavigation(host));
    const timer = setTimeout(useFallback, HOST_TIMEOUT_MS);
    host.then(
      (connected) => {
        clearTimeout(timer);
        resolve(connected);
      },
      () => {
        clearTimeout(timer);
        useFallback();
      },
    );
  });
};

let connection: Promise<Navigation> | undefined;

export const forgeBridgeNavigation: NavigationPort = {
  connect: () => {
    connection ??= connectWithTimeout();
    return connection;
  },
};
