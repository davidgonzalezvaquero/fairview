import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';

const styles = cssMap({
  line: { display: 'flex', justifyContent: 'flex-end' },
  bubble: {
    maxWidth: '80%',
    padding: token('space.100'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.neutral'),
    overflowWrap: 'anywhere',
  },
});

export interface RovoChatProps {
  readonly brief: string;
  readonly changes: readonly string[];
}

/** What HR has asked so far: the brief, then each change. */
export const RovoChat = ({ brief, changes }: RovoChatProps): ReactElement => (
  <Stack space="space.100" as="ul">
    {[brief, ...changes].map((message, index) => (
      <Box as="li" key={`${index}-${message}`} xcss={styles.line}>
        <Box xcss={styles.bubble}>
          <Text>{message}</Text>
        </Box>
      </Box>
    ))}
  </Stack>
);
