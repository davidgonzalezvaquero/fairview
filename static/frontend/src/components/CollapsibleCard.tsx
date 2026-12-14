import Heading from '@atlaskit/heading/heading';
import ChevronDownModule from '@atlaskit/icon/core/chevron-down';
import ChevronRightModule from '@atlaskit/icon/core/chevron-right';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReactElement, ReactNode } from 'react';
import { cssMap } from '@atlaskit/css';
import { token } from '@atlaskit/tokens';
import { atlaskitIcon } from '../features/reviewWizard/components/atlaskitIcon';
import { useRememberedToggle } from '../hooks/useRememberedToggle';
import { Card, type CardTone } from './Card';

const ChevronDownIcon = atlaskitIcon(ChevronDownModule);
const ChevronRightIcon = atlaskitIcon(ChevronRightModule);

const styles = cssMap({
  toggle: {
    display: 'flex',
    alignItems: 'center',
    gap: token('space.100'),
    minHeight: '32px',
    borderWidth: 0,
    borderRadius: token('radius.small'),
    backgroundColor: token('color.background.neutral.subtle'),
    color: token('color.text'),
    font: token('font.heading.small'),
    cursor: 'pointer',
    paddingBlock: token('space.050'),
    paddingInlineStart: token('space.050'),
    paddingInlineEnd: token('space.100'),
    marginInlineStart: token('space.negative.050'),
    '&:hover': { backgroundColor: token('color.background.neutral.subtle.hovered') },
    '&:active': { backgroundColor: token('color.background.neutral.subtle.pressed') },
  },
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
  readonly tone?: CardTone;
  readonly children: ReactNode;
}

/**
 * Card whose body can be collapsed with its title; the state is remembered by `storageKey`.
 * The button sits inside the heading, so it is named by the title and the heading stays in
 * the page outline.
 */
export const CollapsibleCard = ({
  title,
  storageKey,
  aside,
  titleIcon,
  defaultOpen = true,
  tone,
  children,
}: CollapsibleCardProps): ReactElement => {
  const [open, setOpen] = useRememberedToggle(storageKey, defaultOpen);
  const Chevron = open ? ChevronDownIcon : ChevronRightIcon;
  return (
    <Card tone={tone}>
      <Stack space="space.150">
        <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
          <Heading as="h2" size="small">
            <Pressable xcss={styles.toggle} aria-expanded={open} onClick={() => setOpen(!open)}>
              <Chevron label="" size="small" color={token('color.icon.subtle')} />
              {titleIcon}
              {title}
            </Pressable>
          </Heading>
          {open && aside}
        </Inline>
        {open && children}
      </Stack>
    </Card>
  );
};
