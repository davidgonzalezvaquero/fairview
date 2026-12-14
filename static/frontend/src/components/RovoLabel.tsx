import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { RovoSparkle } from './RovoSparkle';

export interface RovoLabelProps {
  /** Defaults to `by Rovo`; the answer form uses `Suggested by Rovo`. */
  readonly text?: string;
}

/**
 * The Rovo sparkle next to a grey label. Blocks written by Rovo also take ADS's AI style
 * (`Card tone="rovo"`, Improvements v2).
 */
export const RovoLabel = ({ text = 'by Rovo' }: RovoLabelProps): ReactElement => (
  <Inline space="space.050" alignBlock="center">
    <RovoSparkle />
    <Text size="small" color="color.text.subtle">
      {text}
    </Text>
  </Inline>
);
