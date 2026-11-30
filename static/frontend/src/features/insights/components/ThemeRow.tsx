import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewThemeView, ThemeScopeView } from '@shared/types';
import type { ReactElement } from 'react';

const styles = cssMap({
  row: { borderRadius: token('radius.small'), padding: token('space.100') },
  CONCERN: { backgroundColor: token('color.background.warning') },
  STRENGTH: { backgroundColor: token('color.background.success') },
});

const scopeText = (scope: ThemeScopeView): string => {
  if (scope.kind === 'TEAMS') return `${scope.count} teams`;
  return scope.kind === 'TEAM' ? scope.name : `mostly ${scope.name}`;
};

export interface ThemeRowProps {
  readonly theme: ReviewThemeView;
}

export const ThemeRow = ({ theme }: ThemeRowProps): ReactElement => (
  <Box xcss={cx(styles.row, styles[theme.tone])}>
    <Inline space="space.100" spread="space-between" alignBlock="center">
      <Text weight="bold">{theme.title}</Text>
      <Text size="small" color="color.text.subtle">
        {theme.mentions} {theme.mentions === 1 ? 'mention' : 'mentions'}
        {theme.scope ? ` · ${scopeText(theme.scope)}` : ''}
      </Text>
    </Inline>
  </Box>
);
