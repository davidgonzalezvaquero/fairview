import Lozenge from '@atlaskit/lozenge';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ContextSignalView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatPercent } from '../utils/format';

export const ContextSignal = ({
  signal,
}: {
  readonly signal?: ContextSignalView;
}): ReactElement => {
  if (!signal) return <Text>—</Text>;
  if (signal.kind === 'NONE') return <Text color="color.text.subtle">None</Text>;
  if (signal.kind === 'POSSIBLE_CONTEXT_ISSUE') {
    return <Lozenge appearance="moved">Possible context issue</Lozenge>;
  }
  return <Lozenge>Low evidence ({formatPercent(signal.evidencePercentage ?? null)})</Lozenge>;
};
