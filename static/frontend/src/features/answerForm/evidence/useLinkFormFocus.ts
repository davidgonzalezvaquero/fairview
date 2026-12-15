import { useEffect, useRef, type RefObject } from 'react';

export interface LinkFormFocus {
  readonly formRef: RefObject<HTMLFormElement>;
  readonly triggerRef: RefObject<HTMLButtonElement>;
}

/** Moves focus to the field when the form opens and back to its button when it closes. */
export const useLinkFormFocus = (isOpen: boolean): LinkFormFocus => {
  const formRef = useRef<HTMLFormElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const wasOpen = useRef(isOpen);

  useEffect(() => {
    if (isOpen === wasOpen.current) return;
    wasOpen.current = isOpen;
    if (isOpen) formRef.current?.querySelector('input')?.focus();
    else triggerRef.current?.focus();
  }, [isOpen]);

  return { formRef, triggerRef };
};
