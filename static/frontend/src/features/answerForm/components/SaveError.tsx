import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import SectionMessage from '@atlaskit/section-message/message';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import type { SaveState } from '../use-cases/createAnswerSaver';

const styles = cssMap({ shown: { paddingBlockStart: token('space.200') } });

/** Shown when the call itself failed (Improvements v2 §07), as opposed to a backend refusal. */
const SAVE_FAILED = "Couldn't save your changes. Check your connection and try again.";

/** Save failure under the question card; the region stays mounted so it is announced. */
export const SaveError = ({ saveState }: { readonly saveState: SaveState }): ReactElement => {
  const error = saveState.kind === 'error' ? saveState : undefined;

  // Always mounted, so screen readers announce the message when it appears.
  return (
    <Box role="alert" xcss={error ? styles.shown : undefined}>
      {error && (
        <SectionMessage appearance="error">
          {error.fromBackend ? error.message : SAVE_FAILED}
        </SectionMessage>
      )}
    </Box>
  );
};
