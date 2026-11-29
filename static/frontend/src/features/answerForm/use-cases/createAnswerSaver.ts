import type { SaveAnswerRequest } from '@shared/types';
import { sendAnswer, withoutUrls, type SaveAnswerFn } from './sendAnswer';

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
  readonly save: SaveAnswerFn;
  readonly onState: (state: SaveState) => void;
  /** Evidence URLs already saved, by question. */
  readonly savedUrls: ReadonlyMap<string, readonly string[]>;
  /** The backend refused these links: they must leave the draft. */
  readonly onRejected: (questionId: string, urls: readonly string[]) => void;
  readonly delayMs: number;
}

const SAVE_ERROR = 'Unable to save your answer';

/**
 * Saves run one at a time: the backend upsert has no unique index, so two
 * concurrent saves of the same question could create two rows.
 */
export const createAnswerSaver = (options: AnswerSaverOptions): AnswerSaver => {
  const { save, onState, onRejected, delayMs } = options;
  const saved = new Map(options.savedUrls);
  const pending = new Map<string, SaveAnswerRequest>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<string | undefined> = Promise.resolve(undefined);

  const fail = (request: SaveAnswerRequest, message: string): string => {
    // Keep the answer queued for the next attempt unless a newer version arrived.
    if (!pending.has(request.questionId)) pending.set(request.questionId, request);
    onState({ kind: 'error', message });
    return message;
  };

  /** Resolves to the error message, if any. */
  const send = async (request: SaveAnswerRequest): Promise<string | undefined> => {
    const { questionId } = request;
    const outcome = await sendAnswer(save, request, saved.get(questionId) ?? []);
    if (outcome.kind === 'failed') return fail(request, outcome.message);
    const { evidence } = outcome.request;
    if (evidence) {
      saved.set(
        questionId,
        evidence.map((item) => item.url),
      );
    }
    if (outcome.kind === 'saved') return undefined;

    // A newer version queued meanwhile must not send the refused links again.
    const newer = pending.get(questionId);
    if (newer) pending.set(questionId, withoutUrls(newer, outcome.rejectedUrls));
    onRejected(questionId, outcome.rejectedUrls);
    onState({ kind: 'error', message: outcome.message });
    return outcome.message;
  };

  const drain = async (): Promise<string | undefined> => {
    if (pending.size === 0) return undefined;
    onState({ kind: 'saving' });
    for (const [questionId, request] of pending) {
      pending.delete(questionId);
      try {
        const message = await send(request);
        if (message !== undefined) return message;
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
