import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import SectionMessageAction from '@atlaskit/section-message/section-message-action';
import Skeleton from '@atlaskit/skeleton';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { GeneratingBorder } from '../../../components/GeneratingBorder';

const styles = cssMap({
  // Skeleton cards sit on the surface, inside the AI-styled container (P-1).
  row: {
    borderRadius: token('radius.medium'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.150'),
  },
});

const ROWS = ['first', 'second', 'third'] as const;

export interface RovoStatusProps {
  readonly status: 'idle' | 'loading' | 'error';
  readonly onRetry: () => void;
}

/** One live region for loading and error: always mounted so changes are announced. */
export const RovoStatus = ({ status, onRetry }: RovoStatusProps): ReactElement => (
  <div aria-live="polite">
    {status === 'loading' && (
      <GeneratingBorder>
        <Stack space="space.150">
          <Text>Rovo is drafting questions…</Text>
          {ROWS.map((row) => (
            <Box key={row} xcss={styles.row}>
              <Stack space="space.100">
                <Skeleton width="70%" height={16} isShimmering />
                <Skeleton width="90%" height={12} isShimmering />
                <Skeleton width="30%" height={12} isShimmering />
              </Stack>
            </Box>
          ))}
        </Stack>
      </GeneratingBorder>
    )}
    {status === 'error' && (
      <SectionMessage
        appearance="warning"
        title="Rovo couldn't draft questions"
        actions={[
          <SectionMessageAction key="retry" onClick={onRetry}>
            Try again
          </SectionMessageAction>,
        ]}
      >
        {/* TODO: "below" no longer fits inside the modal; needs approved copy (docs/DECISIONS.md, P-2). */}
        Try again, or edit the questions below yourself.
      </SectionMessage>
    )}
  </div>
);
