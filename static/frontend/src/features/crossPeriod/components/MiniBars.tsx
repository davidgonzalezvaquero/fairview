import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { brand } from '../../../components/chartTokens';

const HEIGHT = 72;
/** Keeps a tiny non-zero value visible as a bar. */
const MIN_BAR_HEIGHT = 3;

// Columns share the card width.
const styles = cssMap({
  row: { display: 'flex', alignItems: 'flex-end', gap: token('space.100') },
  column: { flexGrow: 1, flexBasis: '0%', minWidth: '0px' },
});

export interface MiniBarsProps {
  /** One value per review, oldest first; null leaves a gap. */
  readonly values: readonly (number | null)[];
  /** Company value of each review: a second bar next to each of `values`. */
  readonly compare?: readonly (number | null)[];
  /** Tooltip heading of each review, same order as `values`. */
  readonly labels: readonly string[];
  readonly format: (value: number | null) => string;
}

const Legend = (): ReactElement => (
  <Inline space="space.150" alignBlock="center">
    {[
      { name: 'Team', fill: brand.fairTeal },
      { name: 'Company', fill: brand.teal300 },
    ].map((item) => (
      <Inline key={item.name} space="space.050" alignBlock="center">
        <svg width="8" height="8" aria-hidden="true">
          <rect width="8" height="8" rx={2} fill={item.fill} />
        </svg>
        <Text size="small" color="color.text.subtle">
          {item.name}
        </Text>
      </Inline>
    ))}
  </Inline>
);

/**
 * Bars of the previous reviews light teal and the latest one dark; with `compare`, team dark and
 * company light in every review. The tooltip is mouse-only on purpose: the bars are not focusable
 * and stay hidden from assistive technology, because the card gives the latest values as text.
 */
export const MiniBars = ({ values, compare, labels, format }: MiniBarsProps): ReactElement => {
  const peak = Math.max(0, ...[...values, ...(compare ?? [])].map((v) => Math.abs(v ?? 0)));
  const heightOf = (value: number | null): number =>
    value === null || peak === 0 ? 0 : Math.max(MIN_BAR_HEIGHT, (Math.abs(value) / peak) * HEIGHT);
  const bar = (value: number | null, x: string, width: string, fill: string): ReactElement => (
    <rect
      x={x}
      y={HEIGHT - heightOf(value)}
      width={width}
      height={heightOf(value)}
      rx={2}
      fill={fill}
    />
  );
  return (
    <Stack space="space.050">
      <Box xcss={styles.row}>
        {values.map((value, index) => {
          const company = compare?.[index] ?? null;
          const title = `${labels[index] ?? ''}: ${format(value)}`;
          return (
            // Position is the identity: the list is fixed per render.
            <Box key={index} xcss={styles.column}>
              <Tooltip content={compare ? `${title} · Company ${format(company)}` : title}>
                <svg width="100%" height={HEIGHT} aria-hidden="true">
                  {compare ? (
                    <>
                      {bar(value, '0%', '48%', brand.fairTeal)}
                      {bar(company, '52%', '48%', brand.teal300)}
                    </>
                  ) : (
                    bar(
                      value,
                      '0%',
                      '100%',
                      index === values.length - 1 ? brand.fairTeal : brand.teal300,
                    )
                  )}
                </svg>
              </Tooltip>
            </Box>
          );
        })}
      </Box>
      {compare && <Legend />}
    </Stack>
  );
};
