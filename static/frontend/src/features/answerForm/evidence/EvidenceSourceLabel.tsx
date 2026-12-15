import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { RovoSparkle } from '../../../components/RovoSparkle';

// `subtler`: the `subtlest` violet disappears on the `discovery` column behind it.
const styles = cssMap({
  label: {
    borderRadius: token('radius.small'),
    paddingBlock: token('space.050'),
    paddingInline: token('space.075'),
  },
  rovo: { backgroundColor: token('color.background.accent.purple.subtler') },
  neutral: { backgroundColor: token('color.background.neutral') },
});

export interface EvidenceSourceLabelProps {
  /** Only when the LLM chose the listed items. */
  readonly isRovo: boolean;
}

export const EvidenceSourceLabel = ({ isRovo }: EvidenceSourceLabelProps): ReactElement => (
  <Inline space="space.050" alignBlock="center" shouldWrap>
    <Box xcss={cx(styles.label, isRovo ? styles.rovo : styles.neutral)}>
      <Inline space="space.050" alignBlock="center">
        {isRovo && <RovoSparkle />}
        <Text size="small" weight="bold">
          {isRovo ? 'Suggested by Rovo' : 'Recent activity'}
        </Text>
      </Inline>
    </Box>
    <Text size="small" color="color.text.subtle">
      from Teamwork Graph
    </Text>
  </Inline>
);
