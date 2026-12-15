import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement, ReactNode } from 'react';
import { Card } from '../../../components/Card';

export interface RemoveSampleDataCardProps {
  readonly hasSampleReviews: boolean;
  readonly isAdding: boolean;
  readonly isRemoving: boolean;
  /** Result of the last removal, when it was the last action. */
  readonly message: ReactNode;
  /** Opens the confirmation: nothing is deleted from here. */
  readonly onRemove: () => void;
}

/** The second box of the Sample data tab: remove every sample review. */
export const RemoveSampleDataCard = ({
  hasSampleReviews,
  isAdding,
  isRemoving,
  message,
  onRemove,
}: RemoveSampleDataCardProps): ReactElement => (
  <Card>
    <Stack space="space.150">
      <Heading as="h2" size="small">
        Remove sample data
      </Heading>
      <Text color="color.text.subtle">
        This deletes every sample review, with its answers and summaries. Real reviews are not
        affected.
      </Text>
      {message}
      <Inline>
        <Button
          isDisabled={!hasSampleReviews || isAdding}
          isLoading={isRemoving}
          onClick={onRemove}
        >
          Remove sample data
        </Button>
      </Inline>
    </Stack>
  </Card>
);
