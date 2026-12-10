import { cssMap } from '@atlaskit/css';
import { Anchor } from '@atlaskit/primitives/compiled/anchor';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { token } from '@atlaskit/tokens';
import type { MouseEvent, ReactElement, ReactNode } from 'react';

const styles = cssMap({
  link: {
    backgroundColor: token('color.background.neutral.subtle'),
    padding: token('space.0'),
    color: token('color.link'),
    fontWeight: token('font.weight.medium'),
    textDecoration: 'none',
    // A button centres wrapped text; a link reads from the start.
    textAlign: 'start',
    '&:hover': { textDecoration: 'underline' },
  },
});

export interface TextLinkProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
  /** Full site link. With it the element is a real `<a>`: Ctrl or middle click opens a tab. */
  readonly href?: string;
}

const isPlainClick = (event: MouseEvent): boolean =>
  event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;

/**
 * Link to another view of the app. A plain click moves inside the app through `onClick`;
 * the browser handles the rest of clicks with `href`. Without `href` it falls back to a button.
 */
export const TextLink = ({ children, onClick, href }: TextLinkProps): ReactElement => {
  if (!href) {
    return (
      <Pressable xcss={styles.link} onClick={onClick}>
        {children}
      </Pressable>
    );
  }
  return (
    <Anchor
      href={href}
      xcss={styles.link}
      onClick={(event: MouseEvent<HTMLAnchorElement>) => {
        if (!isPlainClick(event)) return;
        event.preventDefault();
        onClick();
      }}
    >
      {children}
    </Anchor>
  );
};
