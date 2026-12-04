import { cssMap } from '@atlaskit/css';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  link: {
    backgroundColor: token('color.background.neutral.subtle'),
    padding: token('space.0'),
    color: token('color.link'),
    fontWeight: token('font.weight.medium'),
    textDecoration: 'underline',
    // A button centres wrapped text; a link reads from the start.
    textAlign: 'start',
  },
});

export interface TextLinkProps {
  readonly children: ReactNode;
  readonly onClick: () => void;
}

/** Looks like a link, behaves like a button: it switches the in-app view, there is no URL. */
export const TextLink = ({ children, onClick }: TextLinkProps): ReactElement => (
  <Pressable xcss={styles.link} onClick={onClick}>
    {children}
  </Pressable>
);
