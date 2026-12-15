import type { Result, SaveAnswerRequest, SaveAnswerResponse } from '@shared/types';

export type SaveAnswerFn = (request: SaveAnswerRequest) => Promise<Result<SaveAnswerResponse>>;

export type UrlRenames = NonNullable<SaveAnswerResponse['renamedEvidenceUrls']>;

export type SendOutcome =
  | {
      readonly kind: 'saved';
      readonly savedUrls: readonly string[] | undefined;
      readonly renames: UrlRenames;
      /** Links over the per-call limit were left for a following call. */
      readonly isPartial: boolean;
    }
  | { readonly kind: 'failed'; readonly message: string }
  /** Nothing was saved: the backend named the links it refuses. */
  | { readonly kind: 'rejected'; readonly message: string; readonly urls: readonly string[] };

export const withoutUrls = (
  request: SaveAnswerRequest,
  urls: readonly string[],
): SaveAnswerRequest =>
  request.evidence
    ? { ...request, evidence: request.evidence.filter((item) => !urls.includes(item.url)) }
    : request;

export const withRenamedUrls = (
  request: SaveAnswerRequest,
  renames: UrlRenames,
): SaveAnswerRequest => {
  if (!request.evidence || renames.length === 0) return request;
  const savedAs = new Map(renames.map(({ requested, saved }) => [requested, saved]));
  const byUrl = new Map(
    request.evidence.map((item) => {
      const url = savedAs.get(item.url) ?? item.url;
      return [url, { ...item, url }];
    }),
  );
  return { ...request, evidence: [...byUrl.values()] };
};

/** What one call can take: the links already saved plus at most `maxNew` new ones. */
const nextBatch = (
  request: SaveAnswerRequest,
  savedUrls: readonly string[],
  maxNew: number | undefined,
): SaveAnswerRequest => {
  if (!request.evidence || maxNew === undefined || maxNew < 1) return request;
  const later = request.evidence.filter((item) => !savedUrls.includes(item.url)).slice(maxNew);
  return withoutUrls(
    request,
    later.map((item) => item.url),
  );
};

export const sendAnswer = async (
  save: SaveAnswerFn,
  request: SaveAnswerRequest,
  savedUrls: readonly string[],
  maxNew: number | undefined,
): Promise<SendOutcome> => {
  const batch = nextBatch(request, savedUrls, maxNew);
  const result = await save(batch);
  const sent = batch.evidence?.map((item) => item.url) ?? [];

  if (!result.ok) {
    const { message, rejectedUrls = [] } = result.error;
    // Only retry when something sent can be removed; otherwise it would loop.
    return rejectedUrls.some((url) => sent.includes(url))
      ? { kind: 'rejected', message, urls: rejectedUrls }
      : { kind: 'failed', message };
  }

  const renames = result.value.renamedEvidenceUrls ?? [];
  return {
    kind: 'saved',
    savedUrls: withRenamedUrls(batch, renames).evidence?.map((item) => item.url),
    renames,
    isPartial: sent.length < (request.evidence?.length ?? 0),
  };
};
