import type { RemoteResult } from './useRemoteResult';

type Sentences<K extends string> = Readonly<Partial<Record<K, string>>>;

/** What the sentence slots need: a loading flag and the sentences that arrived. */
export interface Summaries<K extends string> {
  /** True while Rovo is still writing and the view is not hidden. */
  readonly pending: boolean;
  readonly sentences: Sentences<K>;
}

interface SummariesPayload<K extends string> {
  readonly hidden: boolean;
  readonly sentences: Sentences<K>;
}

const none = <K extends string>(pending: boolean): Summaries<K> => ({
  pending,
  sentences: {} as Sentences<K>,
});

/**
 * Hidden, failed or missing sentences show nothing. While a request is running the previous
 * sentences are dropped (they belong to another filter); a previous `hidden` stays hidden.
 */
export const toSummaries = <K extends string>(
  remote: RemoteResult<SummariesPayload<K>>,
): Summaries<K> => {
  // No log here: this runs on every render, and the resolver already logs the failure.
  if (remote.error || remote.data?.hidden) return none(false);
  if (remote.isLoading) return none(true);
  return { pending: false, sentences: remote.data?.sentences ?? none<K>(false).sentences };
};
