import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { RovoSparkle } from './RovoSparkle';

export interface RovoLabelProps {
  /** Defaults to `by Rovo`; the answer form uses `Suggested by Rovo`. */
  readonly text?: string;
}

/**
 * The only violet outside charts (decision P-1): the Rovo sparkle next to a grey label. Rovo
 * content sits in ordinary white cards, never in a violet container.
 */
export const RovoLabel = ({ text = 'by Rovo' }: RovoLabelProps): ReactElement => (
  <Inline space="space.050" alignBlock="center">
    <RovoSparkle />
    <Text size="small" color="color.text.subtle">
      {text}
    </Text>
  </Inline>
);
