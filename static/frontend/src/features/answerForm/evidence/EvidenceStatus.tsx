import { Box } from '@atlaskit/primitives/compiled/box';
import SectionMessage from '@atlaskit/section-message/message';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';
import { needsEvidence } from './needsEvidence';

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
}: EvidenceStatusProps): ReactElement | null => {
  if (rating === undefined || !requiredRatings.includes(rating)) return null;
  const isMissing = needsEvidence(rating, requiredRatings, attachedCount);

  return (
    <Box role="status">
      <SectionMessage appearance={isMissing ? 'warning' : 'success'}>
        {isMissing ? MISSING_EVIDENCE_MESSAGE : EVIDENCE_ADDED_MESSAGE}
      </SectionMessage>
    </Box>
  );
};
