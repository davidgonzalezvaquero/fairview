import { invoke as bridgeInvoke } from '@forge/bridge';

/** Forge may wrap the resolver result in `{ body }`; `unwrapResponse` handles both. */
type BridgeResponse<T> = T | { readonly body: T };

interface Prefetched {
  readonly startedAt: number;
  readonly response: Promise<unknown>;
}

/** Older than this, a prefetched answer is dropped and the screen asks again. */
const MAX_AGE_MS = 30_000;

const prefetched = new Map<string, Prefetched>();

const keyOf = (functionKey: string, payload: object): string =>
  `${functionKey}:${JSON.stringify(payload)}`;

const call = <T>(functionKey: string, payload: object): Promise<BridgeResponse<T>> =>
  bridgeInvoke<T>(functionKey, { ...payload }) as Promise<BridgeResponse<T>>;

/** Starts a call now; the first `invoke` with the same key and payload receives it. */
export const prefetchInvoke = (functionKey: string, payload: object = {}): void => {
  const key = keyOf(functionKey, payload);
  if (prefetched.has(key)) return;
  const response = call<unknown>(functionKey, payload);
  // Nobody may ever read it (the user is sent elsewhere): never an unhandled rejection.
  response.catch(() => undefined);
  prefetched.set(key, { startedAt: Date.now(), response });
};

/**
 * `invoke` with a one-shot prefetch: the entry point starts the first calls of a screen
 * while React and the current user are still loading, and the screen picks up that
 * request instead of starting its own. Permissions stay in the resolvers: a prefetch
 * is the same call the screen would make.
 */
export const invoke = <Payload extends object, T>(
  functionKey: string,
  payload: Payload,
): Promise<BridgeResponse<T>> => {
  const key = keyOf(functionKey, payload);
  const entry = prefetched.get(key);
  if (entry) {
    prefetched.delete(key);
    if (Date.now() - entry.startedAt <= MAX_AGE_MS) {
      return entry.response as Promise<BridgeResponse<T>>;
    }
  }
  return call<T>(functionKey, payload);
};
