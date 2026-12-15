import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

// Same look as the ADS Tooltip: bold neutral surface, inverse text.
const styles = cssMap({
  box: {
    backgroundColor: token('color.background.neutral.bold'),
    borderRadius: token('radius.small'),
    paddingBlock: token('space.050'),
    paddingInline: token('space.100'),
    boxShadow: token('elevation.shadow.overlay'),
  },
});

export interface ChartTooltipContentProps {
  /** First line, in bold (usually the review). */
  readonly title?: string;
  readonly lines: readonly string[];
}

/** Visual complement of a chart: the same numbers are in the screen-reader table. */
export const ChartTooltipContent = ({ title, lines }: ChartTooltipContentProps): ReactElement => (
  <Box xcss={styles.box}>
    <Stack>
      {title && (
        <Text size="small" weight="bold" color="color.text.inverse">
          {title}
        </Text>
      )}
      {lines.map((line) => (
        <Text key={line} size="small" color="color.text.inverse">
          {line}
        </Text>
      ))}
    </Stack>
  </Box>
);
