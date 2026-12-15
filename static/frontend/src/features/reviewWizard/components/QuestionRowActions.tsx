import Button from '@atlaskit/button/default/button';
import { IconButton } from '@atlaskit/button/new';
import { DropdownMenu } from '@atlaskit/dropdown-menu/dropdown-menu';
import { DropdownItem } from '@atlaskit/dropdown-menu/dropdown-item';
import { DropdownItemGroup } from '@atlaskit/dropdown-menu/dropdown-item-group';
import ShowMoreModule from '@atlaskit/icon/core/show-more-horizontal';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../../components/atlaskitIcon';

const ShowMoreIcon = atlaskitIcon(ShowMoreModule);

export interface QuestionRowActionsProps {
  readonly position: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  /** Only the collapsed row offers Edit; the open one has Done instead. */
  readonly onEdit?: () => void;
  readonly onMove: (delta: -1 | 1) => void;
  readonly onRemove: () => void;
}

/** `Edit` and a `…` menu with Move up, Move down and Remove (decision P-2). */
export const QuestionRowActions = ({
  position,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onRemove,
}: QuestionRowActionsProps): ReactElement => (
  <Inline space="space.050" alignBlock="center">
    {onEdit && (
      <Button
        appearance="subtle"
        spacing="compact"
        aria-label={`Edit question ${position}`}
        onClick={onEdit}
      >
        Edit
      </Button>
    )}
    <DropdownMenu<HTMLButtonElement>
      placement="bottom-end"
      trigger={({ triggerRef, ...triggerProps }) => (
        <IconButton
          {...triggerProps}
          ref={triggerRef}
          appearance="subtle"
          spacing="compact"
          icon={ShowMoreIcon}
          label={`More actions for question ${position}`}
        />
      )}
    >
      <DropdownItemGroup>
        <DropdownItem isDisabled={isFirst} onClick={() => onMove(-1)}>
          Move up
        </DropdownItem>
        <DropdownItem isDisabled={isLast} onClick={() => onMove(1)}>
          Move down
        </DropdownItem>
        <DropdownItem onClick={onRemove}>Remove</DropdownItem>
      </DropdownItemGroup>
    </DropdownMenu>
  </Inline>
);
