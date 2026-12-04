import { useCallback, useState } from 'react';

const PREFIX = 'fairview:open:';

const readStored = (key: string, initial: boolean): boolean => {
  try {
    const stored = window.localStorage.getItem(PREFIX + key);
    return stored === null ? initial : stored === '1';
  } catch {
    // Storage can be blocked inside the iframe; the toggle then just forgets.
    return initial;
  }
};

/** Open/closed flag remembered per key in this browser (localStorage, not per user). */
export const useRememberedToggle = (
  key: string,
  initial: boolean,
): readonly [boolean, (open: boolean) => void] => {
  const [open, setOpenState] = useState<boolean>(() => readStored(key, initial));
  const setOpen = useCallback(
    (next: boolean): void => {
      setOpenState(next);
      try {
        window.localStorage.setItem(PREFIX + key, next ? '1' : '0');
      } catch {
        // Ignored: see readStored.
      }
    },
    [key],
  );
  return [open, setOpen] as const;
};
