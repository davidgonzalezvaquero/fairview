import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { brand, chartColors } from '../../../components/chartTokens';

const HEIGHT = 72;
/** Room above and below the bars so the company dot is never cut off at the top or the bottom. */
const PAD = 5;
const DOT_RADIUS = 4;
/** Keeps a tiny non-zero value visible as a bar. */
const MIN_BAR_HEIGHT = 3;

// Columns share the card width.
const styles = cssMap({
  row: { display: 'flex', alignItems: 'flex-start', gap: token('space.100') },
  column: { flexGrow: 1, flexBasis: '0%', minWidth: '0px' },
  // A narrow column breaks `Q4 '26 (2)` before the suffix instead of overlapping its neighbour.
  caption: { textAlign: 'center', overflowWrap: 'anywhere' },
});

export interface MiniBarsProps {
  /** One value per review, oldest first; null leaves a gap. */
  readonly values: readonly (number | null)[];
  /** Company figure of each review: a dot over each of `values`. Null leaves that review without dot. */
  readonly compare?: readonly (number | null)[];
  /** Tooltip heading of each review, same order as `values`. */
  readonly labels: readonly string[];
  /** Short period under each bar (`Q4 '26`), same order as `values`. */
  readonly periods: readonly string[];
  readonly format: (value: number | null) => string;
}

/**
 * Bars of the previous reviews light teal and the latest one dark; with `compare`, a dot marks the
 * company figure of the same review on every bar. The tooltip is mouse-only on purpose: the bars
 * are not focusable and stay hidden from assistive technology, because the card gives the latest
 * values as text.
 */
export const MiniBars = ({
  values,
  compare,
  labels,
  periods,
  format,
}: MiniBarsProps): ReactElement => {
  const peak = Math.max(0, ...[...values, ...(compare ?? [])].map((v) => Math.abs(v ?? 0)));
  const heightOf = (value: number | null): number =>
    value === null || peak === 0 ? 0 : Math.max(MIN_BAR_HEIGHT, (Math.abs(value) / peak) * HEIGHT);
  return (
    <Stack space="space.100">
      <Box xcss={styles.row}>
        {values.map((value, index) => {
          const company = compare?.[index] ?? null;
          const title = `${labels[index] ?? ''}: ${format(value)}`;
          return (
            // Position is the identity: the list is fixed per render.
            <Box key={index} xcss={styles.column}>
              <Stack space="space.050">
                <Tooltip content={compare ? `${title} · Company ${format(company)}` : title}>
                  <svg width="100%" height={HEIGHT + PAD * 2} aria-hidden="true">
                    <rect
                      x="0%"
                      y={PAD + HEIGHT - heightOf(value)}
                      width="100%"
                      height={heightOf(value)}
                      rx={2}
                      fill={index === values.length - 1 ? chartColors.peers : chartColors.previous}
                    />
                    {company !== null && (
                      <circle
                        cx="50%"
                        cy={PAD + HEIGHT - heightOf(company)}
                        r={DOT_RADIUS}
                        fill={brand.white}
                        stroke={brand.teal700}
                        strokeWidth={2}
                      />
                    )}
                  </svg>
                </Tooltip>
                <Box xcss={styles.caption}>
                  <Text size="small" color="color.text.subtle">
                    {periods[index] ?? ''}
                  </Text>
                </Box>
              </Stack>
            </Box>
          );
        })}
      </Box>
    </Stack>
  );
};
