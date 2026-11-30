import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

// Brand semantics: self is amber, peers are teal.
const styles = cssMap({
  SELF: { color: token('color.text.accent.orange.bolder') },
  PEER: { color: token('color.text.accent.teal.bolder') },
});

export interface RoleValueProps {
  readonly role: 'SELF' | 'PEER';
  readonly value: string;
}

export const RoleValue = ({ role, value }: RoleValueProps): ReactElement => (
  <Box as="span" xcss={styles[role]}>
    <Text color="inherit" weight="medium">
      {value}
    </Text>
  </Box>
);
