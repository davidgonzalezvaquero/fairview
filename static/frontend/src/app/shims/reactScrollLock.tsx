import { useEffect, type ReactElement, type ReactNode } from 'react';

// Stand-in for `react-scrolllock` (aliased in vite.config.ts), which only
// @atlaskit/modal-dialog uses. CSSOM writes are allowed by `style-src 'self'`;
// the <style> element the library injects is not.
let locks = 0;
let previous = { boxSizing: '', overflow: '', paddingRight: '' };

const lock = (): void => {
  locks += 1;
  if (locks > 1) return;
  const { style } = document.body;
  const scrollbar = window.innerWidth - document.documentElement.clientWidth;
  const { boxSizing, overflow, paddingRight } = style;
  previous = { boxSizing, overflow, paddingRight };
  style.boxSizing = 'border-box';
  style.overflow = 'hidden';
  if (scrollbar > 0) style.paddingRight = `${scrollbar}px`;
};

const unlock = (): void => {
  locks -= 1;
  if (locks > 0) return;
  Object.assign(document.body.style, previous);
};

interface ScrollLockProps {
  readonly children?: ReactNode;
}

const ScrollLock = ({ children }: ScrollLockProps): ReactElement => {
  useEffect(() => {
    lock();
    return unlock;
  }, []);
  return <>{children}</>;
};

/** `overflow: hidden` does not block touch scrolling, so nothing to re-enable. */
export const TouchScrollable = ({ children }: ScrollLockProps): ReactElement => <>{children}</>;

export default ScrollLock;
