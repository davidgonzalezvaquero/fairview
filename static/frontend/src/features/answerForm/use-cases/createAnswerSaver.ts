import type { Result, SaveAnswerRequest, SaveAnswerResponse } from '@shared/types';

export type SaveState =
  | { readonly kind: 'idle' | 'saving' | 'saved' }
  | { readonly kind: 'error'; readonly message: string };

export interface AnswerSaver {
  /** Queues the latest version of an answer and saves it after the debounce delay. */
  readonly schedule: (request: SaveAnswerRequest) => void;
  /** Saves everything queued now. Resolves to the error message if a save fails. */
  readonly flush: () => Promise<string | undefined>;
}

export interface AnswerSaverOptions {
  readonly save: (request: SaveAnswerRequest) => Promise<Result<SaveAnswerResponse>>;
  readonly onState: (state: SaveState) => void;
  readonly delayMs: number;
}

const SAVE_ERROR = 'Unable to save your answer';

/**
 * Saves run one at a time: the backend upsert has no unique index, so two
 * concurrent saves of the same question could create two rows.
 */
export const createAnswerSaver = ({ save, onState, delayMs }: AnswerSaverOptions): AnswerSaver => {
  const pending = new Map<string, SaveAnswerRequest>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<string | undefined> = Promise.resolve(undefined);

  const fail = (request: SaveAnswerRequest, message: string): string => {
    // Keep the answer queued for the next attempt unless a newer version arrived.
    if (!pending.has(request.questionId)) pending.set(request.questionId, request);
    onState({ kind: 'error', message });
    return message;
  };

  const drain = async (): Promise<string | undefined> => {
    if (pending.size === 0) return undefined;
    onState({ kind: 'saving' });
    for (const [questionId, request] of pending) {
      pending.delete(questionId);
      try {
        const result = await save(request);
        if (!result.ok) return fail(request, result.error.message);
      } catch {
        return fail(request, SAVE_ERROR);
      }
    }
    onState({ kind: 'saved' });
    return undefined;
  };

  const flush = (): Promise<string | undefined> => {
    clearTimeout(timer);
    chain = chain.then(drain);
    return chain;
  };

  return {
    flush,
    schedule: (request) => {
      pending.set(request.questionId, request);
      clearTimeout(timer);
      timer = setTimeout(() => void flush(), delayMs);
    },
  };
};
