import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { ReactElement } from 'react';

export interface QuestionRowActionsProps {
  readonly position: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  /** Only the collapsed row offers Edit; the open one has Done instead. */
  readonly onEdit?: () => void;
  readonly onMove: (delta: -1 | 1) => void;
  readonly onRemove: () => void;
}

export const QuestionRowActions = ({
  position,
  isFirst,
  isLast,
  onEdit,
  onMove,
  onRemove,
}: QuestionRowActionsProps): ReactElement => (
  <Inline space="space.050" alignBlock="center">
    <Button
      appearance="subtle"
      spacing="compact"
      isDisabled={isFirst}
      aria-label={`Move question ${position} up`}
      onClick={() => onMove(-1)}
    >
      Move up
    </Button>
    <Button
      appearance="subtle"
      spacing="compact"
      isDisabled={isLast}
      aria-label={`Move question ${position} down`}
      onClick={() => onMove(1)}
    >
      Move down
    </Button>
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
    <Button
      appearance="subtle"
      spacing="compact"
      aria-label={`Remove question ${position}`}
      onClick={onRemove}
    >
      Remove
    </Button>
  </Inline>
);
