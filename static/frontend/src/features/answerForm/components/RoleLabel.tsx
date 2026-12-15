import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { AssignmentType } from '@shared/types';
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

export interface RoleLabelProps {
  readonly type: AssignmentType;
}

export const RoleLabel = ({ type }: RoleLabelProps): ReactElement => (
  <Box xcss={cx(styles.base, styles[type])}>
    <Text size="small" weight="bold">
      You review as: {type === 'SELF' ? 'Self' : 'Peer'}
    </Text>
  </Box>
);
