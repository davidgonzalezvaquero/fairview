import Lozenge from '@atlaskit/lozenge';
import { Text } from '@atlaskit/primitives/compiled/text';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ContextSignalView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatPercent } from '../utils/format';

const CONTEXT_HINT =
  'Everyone on this project scored lower. It may be a project problem, not a people problem.';

export const ContextSignal = ({
  signal,
}: {
  readonly signal?: ContextSignalView;
}): ReactElement => {
  if (!signal) return <Text>—</Text>;
  if (signal.kind === 'NONE') return <Text color="color.text.subtle">None</Text>;
  if (signal.kind === 'POSSIBLE_CONTEXT_ISSUE') {
    return (
      <Tooltip content={CONTEXT_HINT}>
        <Lozenge appearance="moved">Possible context issue</Lozenge>
      </Tooltip>
    );
  }
  return <Lozenge>Low evidence ({formatPercent(signal.evidencePercentage ?? null)})</Lozenge>;
};
