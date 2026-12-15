import type { MouseEvent } from 'react';

/** A primary-button click without modifiers: the one an in-app link handles itself. */
export const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
