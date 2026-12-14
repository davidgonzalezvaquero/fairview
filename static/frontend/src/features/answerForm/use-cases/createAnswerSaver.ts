import type { SaveAnswerRequest } from '@shared/types';
import {
  sendAnswer,
  withoutUrls,
  withRenamedUrls,
  type SaveAnswerFn,
  type UrlRenames,
} from './sendAnswer';

export type SaveState =
  | { readonly kind: 'idle' | 'saving' | 'saved' }
  | {
      readonly kind: 'error';
      readonly message: string;
      /** The backend answered: `message` says why. Otherwise the call itself failed. */
      readonly fromBackend: boolean;
    };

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
  /** These links were saved under another URL: the draft must use that one. */
  readonly onRenamed: (questionId: string, renames: UrlRenames) => void;
  /** New links one save accepts; the rest go in following saves. */
  readonly maxNewPerSave?: number;
  readonly delayMs: number;
}

const SAVE_ERROR = 'Unable to save your answer';

/**
 * Saves run one at a time: the backend upsert has no unique index, so two
 * concurrent saves of the same question could create two rows.
 */
export const createAnswerSaver = (options: AnswerSaverOptions): AnswerSaver => {
  const { save, onState, onRejected, onRenamed, maxNewPerSave, delayMs } = options;
  const saved = new Map(options.savedUrls);
  const pending = new Map<string, SaveAnswerRequest>();
  let timer: ReturnType<typeof setTimeout> | undefined;
  let chain: Promise<string | undefined> = Promise.resolve(undefined);

  // A newer version queued while saving replaces the one that was sent.
  const latest = (sent: SaveAnswerRequest): SaveAnswerRequest =>
    pending.get(sent.questionId) ?? sent;

  /** Keeps the answer queued for the next attempt. */
  const fail = (request: SaveAnswerRequest, message: string, fromBackend: boolean): string => {
    pending.set(request.questionId, latest(request));
    onState({ kind: 'error', message, fromBackend });
    return message;
  };

  /**
   * One call to the backend. Whatever is still to be sent goes back to the queue, where
   * the running drain picks it up again. Resolves to the error message if the call failed.
   */
  const send = async (
    request: SaveAnswerRequest,
    refusals: Set<string>,
  ): Promise<string | undefined> => {
    const { questionId } = request;
    const outcome = await sendAnswer(save, request, saved.get(questionId) ?? [], maxNewPerSave);
    if (outcome.kind === 'failed') {
      return fail(request, [...new Set([...refusals, outcome.message])].join(' '), true);
    }
    if (outcome.kind === 'rejected') {
      refusals.add(outcome.message);
      pending.set(questionId, withoutUrls(latest(request), outcome.urls));
      onRejected(questionId, outcome.urls);
      return undefined;
    }
    const { savedUrls, renames, isPartial } = outcome;
    if (savedUrls) saved.set(questionId, savedUrls);
    if (isPartial || pending.has(questionId)) {
      pending.set(questionId, withRenamedUrls(latest(request), renames));
    }
    if (renames.length > 0) onRenamed(questionId, renames);
    return undefined;
  };

  /** Resolves to the error message, if a save failed or links were refused. */
  const drain = async (): Promise<string | undefined> => {
    if (pending.size === 0) return undefined;
    onState({ kind: 'saving' });
    const refusals = new Set<string>();
    for (const [questionId, request] of pending) {
      pending.delete(questionId);
      try {
        const failure = await send(request, refusals);
        if (failure !== undefined) return failure;
      } catch {
        return fail(request, SAVE_ERROR, false);
      }
    }
    const message = refusals.size > 0 ? [...refusals].join(' ') : undefined;
    onState(
      message === undefined ? { kind: 'saved' } : { kind: 'error', message, fromBackend: true },
    );
    return message;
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
