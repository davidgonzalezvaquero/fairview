import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  avatar: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '32px',
    height: '32px',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.accent.blue.subtler'),
    color: token('color.text.accent.blue.bolder'),
    fontWeight: token('font.weight.bold'),
  },
});

export interface PersonAvatarProps {
  readonly name: string;
}

const initials = (name: string): string =>
  name
    .split(/\s+/)
    .filter((part) => part.length > 0)
    .slice(0, 2)
    .map((part) => part.charAt(0).toUpperCase())
    .join('');

/** Circle with the person's initials (wireframe 03). Decorative: the name is next to it. */
export const PersonAvatar = ({ name }: PersonAvatarProps): ReactElement => (
  <Box xcss={styles.avatar} aria-hidden="true">
    {initials(name)}
  </Box>
);
