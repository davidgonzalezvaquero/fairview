import Button from '@atlaskit/button/new';
import EditModule from '@atlaskit/icon/core/edit';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const EditIcon = atlaskitIcon(EditModule);

const LOCKED_REASON = 'You can’t edit a review after it’s launched. People may already be answering.';

export interface EditDetailsButtonProps {
  /** Open reviews: the button stays visible but disabled, with the reason as a tooltip. */
  readonly isLocked: boolean;
  readonly onEdit: () => void;
}

export const EditDetailsButton = ({ isLocked, onEdit }: EditDetailsButtonProps): ReactElement => {
  const button = (
    <Button
      iconBefore={(iconProps) => <EditIcon {...iconProps} label="" />}
      isDisabled={isLocked}
      onClick={onEdit}
    >
      Edit details
    </Button>
  );
  if (!isLocked) return button;
  // A disabled button gets no hover or focus: the focusable wrapper carries the tooltip.
  return (
    <Tooltip content={LOCKED_REASON}>
      {(tooltipProps) => (
        <span {...tooltipProps} tabIndex={0}>
          {button}
        </span>
      )}
    </Tooltip>
  );
};
