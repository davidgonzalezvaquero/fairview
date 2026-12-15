import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';
import { Card } from './Card';

// Compiled only extracts cssMap rules used in the same file: keep styles next to their component.
const styles = cssMap({
  value: {
    font: token('font.heading.large'),
    color: token('color.text'),
    fontVariantNumeric: 'tabular-nums',
  },
  muted: {
    font: token('font.heading.large'),
    color: token('color.text.subtlest'),
    fontVariantNumeric: 'tabular-nums',
  },
});

export interface KpiTileProps {
  readonly label: string;
  readonly value: string;
  /** Change against the previous period, already formatted. */
  readonly delta?: string | null;
  /** One line under the value. */
  readonly detail?: string;
  /** Grey value, for figures that are zero because nothing has started (Draft). */
  readonly muted?: boolean;
  /** Extra content under the value, such as the history bars. */
  readonly children?: ReactNode;
}

/** The one KPI card of the app (decision P-6): label, large figure, change and detail. */
export const KpiTile = ({
  label,
  value,
  delta,
  detail,
  muted = false,
  children,
}: KpiTileProps): ReactElement => (
  <Card>
    <Stack space="space.100">
      <Text size="small" color="color.text.subtle">
        {label}
      </Text>
      <Inline space="space.100" alignBlock="baseline" shouldWrap>
        <Box as="span" xcss={muted ? styles.muted : styles.value}>
          {value}
        </Box>
        {delta && (
          <Text size="small" color="color.text.subtle">
            {delta}
          </Text>
        )}
      </Inline>
      {children}
      {detail && (
        <Text size="small" color="color.text.subtle">
          {detail}
        </Text>
      )}
    </Stack>
  </Card>
);
