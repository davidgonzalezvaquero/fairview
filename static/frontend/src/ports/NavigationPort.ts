/** A history entry. */
export interface NavigationLocation {
  readonly pathname: string;
  /** Query string, with or without the leading `?`. Empty when there is none. */
  readonly search: string;
  /** Data kept with the history entry, never in the URL. */
  readonly state?: unknown;
  /** True when reached by going back or forward, not by following a link. */
  readonly isBack?: boolean;
}

/** The history of the app, as seen by the screens. */
export interface Navigation {
  location(): NavigationLocation;
  push(path: string, state?: unknown): void;
  replace(path: string, state?: unknown): void;
  back(): void;
  /** Returns the unsubscribe function. */
  listen(listener: (location: NavigationLocation) => void): () => void;
}

/** Access to the browser URL of the app. */
export interface NavigationPort {
  connect(): Promise<Navigation>;
  /** Full site link to an app path, or `undefined` where there is no host to link to. */
  linkTo(path: string): Promise<string | undefined>;
}
