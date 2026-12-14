import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import SectionMessage from '@atlaskit/section-message/message';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import type { SaveState } from '../use-cases/createAnswerSaver';

const styles = cssMap({ shown: { paddingBlockStart: token('space.200') } });

/** Improvements v2 §07. */
const SAVE_FAILED = "Couldn't save your changes. Check your connection and try again.";

export const SaveError = ({ saveState }: { readonly saveState: SaveState }): ReactElement => {
  const error = saveState.kind === 'error' ? saveState : undefined;

  // Always mounted, so screen readers announce the message when it appears.
  return (
    <Box role="alert" xcss={error ? styles.shown : undefined}>
      {error && (
        <SectionMessage appearance="error">
          {error.fromBackend ?error.message : SAVE_FAILED}
        </SectionMessage>
      )}
    </Box>
  );
};
