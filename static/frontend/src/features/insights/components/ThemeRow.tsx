import { cssMap } from '@atlaskit/css';
import ArrowUpModule from '@atlaskit/icon/core/arrow-up';
import CheckMarkModule from '@atlaskit/icon/core/check-mark';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewThemeView, ThemeScopeView, ThemeTone } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const CheckMark = atlaskitIcon(CheckMarkModule);
const ArrowUp = atlaskitIcon(ArrowUpModule);

// Tone is told by icon and label, not by colour: amber means Self, never red or green.
const styles = cssMap({
  card: {
    flexGrow: 1,
    flexBasis: '240px',
    minWidth: '0px',
    boxSizing: 'border-box',
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.medium'),
    padding: token('space.150'),
    backgroundColor: token('color.background.input'),
  },
  circle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '32px',
    height: '32px',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
  },
});

const TONE_LABEL: Readonly<Record<ThemeTone, string>> = {
  STRENGTH: 'STRENGTH',
  CONCERN: 'WHERE TO GROW',
};

const scopeText = (scope: ThemeScopeView): string => {
  if (scope.kind === 'TEAMS') return `${scope.count} teams`;
  return scope.kind === 'TEAM' ? scope.name : `mostly ${scope.name}`;
};

export interface ThemeRowProps {
  readonly theme: ReviewThemeView;
}

export const ThemeRow = ({ theme }: ThemeRowProps): ReactElement => (
  <Box xcss={styles.card}>
    <Inline space="space.150" alignBlock="start">
      <Box xcss={styles.circle}>
        {theme.tone === 'STRENGTH' ? (
          <CheckMark label="" color={token('color.icon')} />
        ) : (
          <ArrowUp label="" color={token('color.icon')} />
        )}
      </Box>
      <Stack space="space.025">
        <Text size="small" weight="bold" color="color.text.subtle">
          {TONE_LABEL[theme.tone]}
        </Text>
        <Text weight="medium">{theme.title}</Text>
        <Text size="small" color="color.text.subtle">
          {theme.mentions} {theme.mentions === 1 ? 'mention' : 'mentions'}
          {theme.scope ? ` · ${scopeText(theme.scope)}` : ''}
        </Text>
      </Stack>
    </Inline>
  </Box>
);
