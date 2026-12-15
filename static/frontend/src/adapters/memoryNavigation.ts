import type { Navigation, NavigationLocation } from '../ports/NavigationPort';

const toLocation = (path: string, state?: unknown): NavigationLocation => {
  const [pathname = '/', search = ''] = path.split('?');
  return { pathname, search, state };
};

/** History kept in memory, for local Vite where there is no Forge host. */
export const createMemoryNavigation = (): Navigation => {
  const entries: NavigationLocation[] = [toLocation('/')];
  const listeners = new Set<(location: NavigationLocation) => void>();
  const current = (): NavigationLocation => entries[entries.length - 1] ?? toLocation('/');
  const notify = (): void => listeners.forEach((listener) => listener(current()));

  return {
    location: current,
    push: (path, state) => {
      entries.push(toLocation(path, state));
      notify();
    },
    replace: (path, state) => {
      entries[entries.length - 1] = toLocation(path, state);
      notify();
    },
    back: () => {
      if (entries.length > 1) entries.pop();
      entries[entries.length - 1] = { ...current(), isBack: true };
      notify();
    },
    listen: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
};
