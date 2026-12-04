import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';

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
