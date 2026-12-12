import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import SectionMessage from '@atlaskit/section-message/message';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';
import { needsEvidence } from './needsEvidence';

// Space under the question card, only while there is a message.
const styles = cssMap({ shown: { paddingBlockStart: token('space.200') } });

export interface EvidenceStatusProps {
  readonly rating?: Rating;
  readonly requiredRatings: readonly Rating[];
  readonly attachedCount: number;
}

export const MISSING_EVIDENCE_MESSAGE =
  'Ratings of 1 or 5 need at least one piece of evidence. Select one suggested by Rovo or add any work from the Teamwork Graph.';
export const EVIDENCE_ADDED_MESSAGE = 'Evidence added. You can continue.';

export const EvidenceStatus = ({
  rating,
  requiredRatings,
  attachedCount,
}: EvidenceStatusProps): ReactElement => {
  const applies = rating !== undefined && requiredRatings.includes(rating);
  const isMissing = applies && needsEvidence(rating, requiredRatings, attachedCount);

  // Always mounted, like SuggestionsNotice: a live region added together with its message
  // is not announced by screen readers.
  return (
    <Box role="status" xcss={applies ? styles.shown : undefined}>
      {applies && (
        <SectionMessage appearance={isMissing ? 'warning' : 'success'}>
          {isMissing ? MISSING_EVIDENCE_MESSAGE : EVIDENCE_ADDED_MESSAGE}
        </SectionMessage>
      )}
    </Box>
  );
};
