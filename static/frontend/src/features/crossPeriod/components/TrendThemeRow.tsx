import { cssMap, cx } from '@atlaskit/css';
import ArrowDownModule from '@atlaskit/icon/core/arrow-down';
import ArrowRightModule from '@atlaskit/icon/core/arrow-right';
import ArrowUpModule from '@atlaskit/icon/core/arrow-up';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CrossPeriodThemeView, ThemeTrend } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const ArrowUp = atlaskitIcon(ArrowUpModule);
const ArrowRight = atlaskitIcon(ArrowRightModule);
const ArrowDown = atlaskitIcon(ArrowDownModule);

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

const TrendArrow = ({ trend }: { readonly trend: ThemeTrend }): ReactElement => {
  // Decorative: the word next to the arrow carries the meaning.
  if (trend === 'UP') return <ArrowUp label="" color="currentColor" />;
  if (trend === 'DOWN') return <ArrowDown label="" color="currentColor" />;
  return <ArrowRight label="" color="currentColor" />;
};

export interface TrendThemeRowProps {
  readonly theme: CrossPeriodThemeView;
}

export const TrendThemeRow = ({ theme }: TrendThemeRowProps): ReactElement => (
  <Box xcss={cx(styles.row, styles[theme.tone])}>
    <Inline space="space.100" spread="space-between" alignBlock="center">
      <Text weight="bold">{theme.title}</Text>
      <Inline space="space.050" alignBlock="center">
        <TrendArrow trend={theme.trend} />
        <Text size="small" color="color.text.subtle">
          {TREND_LABELS[theme.trend]}
        </Text>
      </Inline>
    </Inline>
  </Box>
);
