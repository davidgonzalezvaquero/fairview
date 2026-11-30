import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CrossPeriodThemeView, ThemeTrend } from '@shared/types';
import type { ReactElement } from 'react';

const styles = cssMap({
  row: { borderRadius: token('radius.small'), padding: token('space.100') },
  CONCERN: { backgroundColor: token('color.background.warning') },
  STRENGTH: { backgroundColor: token('color.background.success') },
});

const TREND_LABELS: Readonly<Record<ThemeTrend, string>> = {
  UP: 'Rising',
  STABLE: 'Stable',
  DOWN: 'Declining',
};

export interface TrendThemeRowProps {
  readonly theme: CrossPeriodThemeView;
}

export const TrendThemeRow = ({ theme }: TrendThemeRowProps): ReactElement => (
  <Box xcss={cx(styles.row, styles[theme.tone])}>
    <Inline space="space.100" spread="space-between" alignBlock="center">
      <Text weight="bold">{theme.title}</Text>
      <Text size="small" color="color.text.subtle">
        {TREND_LABELS[theme.trend]}
      </Text>
    </Inline>
  </Box>
);
