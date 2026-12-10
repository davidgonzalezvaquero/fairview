import StatusWarningModule from '@atlaskit/icon/core/status-warning';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const StatusWarningIcon = atlaskitIcon(StatusWarningModule);

/** Peer results need at least 3 peers (same threshold as Insights); the backend decides. */
export const FEW_PEERS_NOTICE = 'Peer results will stay hidden.';

export const fewPeersMessage = (peerCount: number): string =>
  `${peerCount === 0 ? 'No peers.' : `Only ${peerCount} ${peerCount === 1 ? 'peer' : 'peers'}.`} ${FEW_PEERS_NOTICE}`;

export interface FewPeersNoticeProps {
  readonly peerCount: number;
}

export const FewPeersNotice = ({ peerCount }: FewPeersNoticeProps): ReactElement => (
  <Text size="small" color="color.text.warning">
    {fewPeersMessage(peerCount)}
  </Text>
);

/**
 * Draft only: an icon with the same text as a tooltip and accessible name. The Definition asks
 * for «No alerts» in Draft; decision P-4 keeps the warning, but small (PENDIENTE.md §3).
 */
export const FewPeersIcon = ({ peerCount }: FewPeersNoticeProps): ReactElement => (
  <Tooltip content={fewPeersMessage(peerCount)}>
    <StatusWarningIcon label={fewPeersMessage(peerCount)} color={token('color.icon.warning')} />
  </Tooltip>
);
