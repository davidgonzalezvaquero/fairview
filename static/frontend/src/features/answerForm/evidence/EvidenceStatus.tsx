import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { Rating } from '@shared/types';
import type { ReactElement } from 'react';
import { needsEvidence } from './needsEvidence';

export interface EvidenceStatusProps {
  readonly rating?: Rating;
  readonly requiredRatings: readonly Rating[];
  readonly attachedCount: number;
}

export const EvidenceStatus = ({
  rating,
  requiredRatings,
  attachedCount,
}: EvidenceStatusProps): ReactElement | null => {
  if (rating === undefined || !requiredRatings.includes(rating)) return null;
  const isMissing = needsEvidence(rating, requiredRatings, attachedCount);
  const items = attachedCount === 1 ? 'item' : 'items';

  return (
    <Box role="status">
      <SectionMessage appearance={isMissing ? 'warning' : 'success'}>
        <Text weight="bold">A {rating} needs evidence.</Text>{' '}
        {isMissing
          ? 'Attach at least one item to continue.'
          : `${attachedCount} ${items} attached — you can submit this answer.`}
      </SectionMessage>
    </Box>
  );
};
