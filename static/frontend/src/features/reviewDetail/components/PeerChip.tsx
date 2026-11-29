import Tag from '@atlaskit/tag/removable-tag';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReviewPeerView } from '@shared/types';
import type { ReactElement } from 'react';

export interface PeerChipProps {
  readonly peer: ReviewPeerView;
  readonly isRemovable: boolean;
  readonly onRemove: (assignmentId: string) => void;
}

/** Peer chip. The assignment reason (sent by the backend only in Draft) shows as a tooltip. */
export const PeerChip = ({ peer, isRemovable, onRemove }: PeerChipProps): ReactElement => {
  const chip = (
    <Tag
      text={peer.displayName}
      color="teal"
      isRemovable={isRemovable}
      // Tag appends its text to this label: "Remove <displayName>".
      removeButtonLabel="Remove"
      onAfterRemoveAction={() => onRemove(peer.assignmentId)}
    />
  );
  return peer.reason ? <Tooltip content={peer.reason}>{chip}</Tooltip> : chip;
};
