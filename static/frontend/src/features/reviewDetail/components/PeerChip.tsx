import Avatar from '@atlaskit/avatar/avatar';
import AvatarTag from '@atlaskit/tag/avatar-tag';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReviewPeerView } from '@shared/types';
import type { ReactElement } from 'react';

export interface PeerChipProps {
  readonly peer: ReviewPeerView;
  readonly isRemovable: boolean;
  readonly onRemove: (assignmentId: string) => void;
}

/**
 * Peer chip: the ADS tag for people, rounded (decision P-6). The DTO carries no photo, so the
 * avatar is the ADS default. The assignment reason (sent only in Draft) shows as a tooltip.
 */
export const PeerChip = ({ peer, isRemovable, onRemove }: PeerChipProps): ReactElement => {
  const chip = (
    <AvatarTag
      type="user"
      text={peer.displayName}
      avatar={Avatar}
      isRemovable={isRemovable}
      // The tag appends its text to this label: "Remove <displayName>".
      removeButtonLabel="Remove"
      onAfterRemoveAction={() => onRemove(peer.assignmentId)}
    />
  );
  return peer.reason ? <Tooltip content={peer.reason}>{chip}</Tooltip> : chip;
};
