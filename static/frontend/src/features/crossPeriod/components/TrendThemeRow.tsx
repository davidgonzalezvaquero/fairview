import { cssMap } from '@atlaskit/css';
import ArrowDownRightModule from '@atlaskit/icon/core/arrow-down-right';
import ArrowRightModule from '@atlaskit/icon/core/arrow-right';
import ArrowUpRightModule from '@atlaskit/icon/core/arrow-up-right';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { CrossPeriodThemeView, ThemeTone, ThemeTrend } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const ArrowUp = atlaskitIcon(ArrowUpRightModule);
const ArrowRight = atlaskitIcon(ArrowRightModule);
const ArrowDown = atlaskitIcon(ArrowDownRightModule);

// Neutral rows with a separator: the tone is written in words, never as yellow or green.
const styles = cssMap({
  row: {
    borderBottomWidth: token('border.width'),
    borderBottomStyle: 'solid',
    borderBottomColor: token('color.border'),
    paddingBlock: token('space.150'),
  },
  circle: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    width: '32px',
    height: '32px',
    flexShrink: 0,
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
    color: token('color.text.subtle'),
  },
  trend: { width: '88px', flexShrink: 0 },
});

const TREND_LABELS: Readonly<Record<ThemeTrend, string>> = {
  UP: 'Rising',
  STABLE: 'Stable',
  DOWN: 'Falling',
};

const TONE_LABELS: Readonly<Record<ThemeTone, string>> = {
  STRENGTH: 'Strength',
  CONCERN: 'Where to grow',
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
  <Box xcss={styles.row}>
    <Inline space="space.200" alignBlock="center">
      <Inline space="space.100" alignBlock="center" xcss={styles.trend}>
        <Box xcss={styles.circle}>
          <TrendArrow trend={theme.trend} />
        </Box>
        <Text>{TREND_LABELS[theme.trend]}</Text>
      </Inline>
      <Stack>
        <Text weight="bold">{theme.title}</Text>
        <Text size="small" color="color.text.subtle">
          {TONE_LABELS[theme.tone]}
        </Text>
      </Stack>
    </Inline>
  </Box>
);
