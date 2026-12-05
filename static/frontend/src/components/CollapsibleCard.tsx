import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReactElement, ReactNode } from 'react';
import { cssMap } from '@atlaskit/css';
import { token } from '@atlaskit/tokens';
import { useRememberedToggle } from '../hooks/useRememberedToggle';
import { Card } from './Card';

const styles = cssMap({
  toggle: {
    display: 'flex',
    alignItems: 'center',
    gap: token('space.100'),
    borderWidth: 0,
    backgroundColor: token('color.background.neutral.subtle'),
    color: token('color.text'),
    cursor: 'pointer',
    padding: token('space.0'),
    '&:hover': { color: token('color.text.subtle') },
    '&:focus-visible': { outlineOffset: token('space.025') },
  },
  glyph: { width: '16px', textAlign: 'center', color: token('color.text.subtle') },
});

export interface CollapsibleCardProps {
  readonly title: string;
  /** Remembers the open state of this container; unique per screen. */
  readonly storageKey: string;
  /** Right side of the title row: legend or label. */
  readonly aside?: ReactNode;
  /** Decorative icon before the title (e.g. the Rovo sparkle). */
  readonly titleIcon?: ReactNode;
  readonly defaultOpen?: boolean;
  readonly children: ReactNode;
}

/** Card whose body can be collapsed with its title; the state is remembered by `storageKey`. */
export const CollapsibleCard = ({
  title,
  storageKey,
  aside,
  titleIcon,
  defaultOpen = true,
  children,
}: CollapsibleCardProps): ReactElement => {
  const [open, setOpen] = useRememberedToggle(storageKey, defaultOpen);
  return (
    <Card>
      <Stack space="space.150">
        <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
          <Pressable xcss={styles.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Box as="span" xcss={styles.glyph} aria-hidden="true">
              {open ? '▾' : '▸'}
            </Box>
            {titleIcon}
            <Heading as="h2" size="xsmall">
              {title}
            </Heading>
          </Pressable>
          {open && aside}
        </Inline>
        {open && children}
      </Stack>
    </Card>
  );
};
