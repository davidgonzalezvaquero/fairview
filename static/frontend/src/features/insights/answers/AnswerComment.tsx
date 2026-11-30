import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  quote: {
    backgroundColor: token('color.background.neutral.subtle.hovered'),
    borderRadius: token('radius.large'),
    padding: token('space.150'),
    overflowWrap: 'anywhere',
  },
});

export interface AnswerCommentProps {
  /** `Self` or `Peer A/B/C`. */
  readonly label: string;
  readonly comment?: string;
  readonly children?: ReactNode;
}

export const AnswerComment = ({ label, comment, children }: AnswerCommentProps): ReactElement => (
  <Box xcss={styles.quote}>
    <Stack space="space.050">
      <Text as="p">
        <Text weight="bold">{label}:</Text>
        {comment ? ` “${comment}”` : ''}
      </Text>
      {children}
    </Stack>
  </Box>
);
