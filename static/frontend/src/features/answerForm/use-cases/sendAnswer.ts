import type { Result, SaveAnswerRequest, SaveAnswerResponse } from '@shared/types';

export type SaveAnswerFn = (request: SaveAnswerRequest) => Promise<Result<SaveAnswerResponse>>;

export type SendOutcome =
  | { readonly kind: 'saved'; readonly request: SaveAnswerRequest }
  | { readonly kind: 'failed'; readonly message: string }
  /** The answer was saved without the links the backend refused. */
  | {
      readonly kind: 'rejected';
      readonly message: string;
      readonly request: SaveAnswerRequest;
      readonly rejectedUrls: readonly string[];
    };

export const withoutUrls = (
  request: SaveAnswerRequest,
  urls: readonly string[],
): SaveAnswerRequest =>
  request.evidence
    ? { ...request, evidence: request.evidence.filter((item) => !urls.includes(item.url)) }
    : request;

/**
 * The backend rejects a whole save for one bad link and does not say which one. On a
 * validation error, retry without the links that were never saved: if that works, they
 * were the cause.
 */
export const sendAnswer = async (
  save: SaveAnswerFn,
  request: SaveAnswerRequest,
  savedUrls: readonly string[],
): Promise<SendOutcome> => {
  const result = await save(request);
  if (result.ok) return { kind: 'saved', request };

  const { code, message } = result.error;
  const rejectedUrls = (request.evidence ?? [])
    .map((item) => item.url)
    .filter((url) => !savedUrls.includes(url));
  if (code !== 'VALIDATION_ERROR' || rejectedUrls.length === 0) {
    return { kind: 'failed', message };
  }

  const reduced = withoutUrls(request, rejectedUrls);
  const retry = await save(reduced);
  return retry.ok
    ? { kind: 'rejected', message, request: reduced, rejectedUrls }
    : { kind: 'failed', message };
};
