import { cssMap } from '@atlaskit/css';
import ThumbsDownModule from '@atlaskit/icon/core/thumbs-down';
import ThumbsUpModule from '@atlaskit/icon/core/thumbs-up';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewThemeView, ThemeScopeView, ThemeTone } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const ThumbsUp = atlaskitIcon(ThumbsUpModule);
const ThumbsDown = atlaskitIcon(ThumbsDownModule);

// Tone is told by icon and text, not by red or green: both use the neutral surface.
const styles = cssMap({
  row: {
    borderRadius: token('radius.small'),
    padding: token('space.100'),
    backgroundColor: token('color.background.neutral'),
  },
});

const TONE_LABEL: Readonly<Record<ThemeTone, string>> = {
  STRENGTH: 'Positive theme',
  CONCERN: 'Area to improve',
};

const scopeText = (scope: ThemeScopeView): string => {
  if (scope.kind === 'TEAMS') return `${scope.count} teams`;
  return scope.kind === 'TEAM' ? scope.name : `mostly ${scope.name}`;
};

export interface ThemeRowProps {
  readonly theme: ReviewThemeView;
}

export const ThemeRow = ({ theme }: ThemeRowProps): ReactElement => (
  <Box xcss={styles.row}>
    <Inline space="space.100" spread="space-between" alignBlock="center">
      <Inline space="space.100" alignBlock="center">
        {theme.tone === 'STRENGTH' ? (
          <ThumbsUp label={TONE_LABEL.STRENGTH} color={token('color.icon.accent.teal')} />
        ) : (
          <ThumbsDown label={TONE_LABEL.CONCERN} color={token('color.icon.accent.orange')} />
        )}
        <Text weight="bold">{theme.title}</Text>
      </Inline>
      <Text size="small" color="color.text.subtle">
        {theme.mentions} {theme.mentions === 1 ? 'mention' : 'mentions'}
        {theme.scope ? ` · ${scopeText(theme.scope)}` : ''}
      </Text>
    </Inline>
  </Box>
);
