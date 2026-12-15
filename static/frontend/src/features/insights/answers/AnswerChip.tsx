import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';

// Brand semantics: self is amber, peers are teal.
const styles = cssMap({
  base: {
    borderRadius: token('radius.small'),
    paddingBlock: token('space.050'),
    paddingInline: token('space.100'),
  },
  SELF: { backgroundColor: token('color.background.accent.orange.subtlest') },
  PEER: { backgroundColor: token('color.background.accent.teal.subtlest') },
});

export interface AnswerChipProps {
  readonly role: 'SELF' | 'PEER';
  readonly label: string;
  readonly rating: Rating;
}

export const AnswerChip = ({ role, label, rating }: AnswerChipProps): ReactElement => (
  <Box as="span" xcss={cx(styles.base, styles[role])}>
    <Text size="small" weight="bold">
      {label} · {rating}
    </Text>
  </Box>
);
