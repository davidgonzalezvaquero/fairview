import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';

/** Launch is owned by FV-2; FV-1 only paints the Draft empty state. */
export const DraftInsights = (): ReactElement => (
  <Stack space="space.100">
    <Text weight="bold">No insights yet</Text>
    <Text>
      Launch email each person their self-review, plus one for every peer review they were assigned.
    </Text>
    {/* TODO(FV-2): add the Launch review button and its confirmation. */}
  </Stack>
);
