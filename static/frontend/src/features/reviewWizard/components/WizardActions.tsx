import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { ReactElement } from 'react';

export interface WizardActionsProps {
  readonly isFirstStep: boolean;
  readonly isLastStep: boolean;
  readonly isSaving: boolean;
  readonly onCancel: () => void;
  readonly onBack: () => void;
  readonly onNext: () => void;
  readonly onSave: () => void;
}

/** Page header actions of the wizard (Improvements v2 §04): `Save review` replaces `Next` at the end. */
export const WizardActions = ({
  isFirstStep,
  isLastStep,
  isSaving,
  onCancel,
  onBack,
  onNext,
  onSave,
}: WizardActionsProps): ReactElement => (
  <Inline space="space.100">
    <Button onClick={onCancel}>Cancel</Button>
    {!isFirstStep && (
      <Button isDisabled={isSaving} onClick={onBack}>
        Back
      </Button>
    )}
    {/* Keys: `Next` must not turn into `Save review` under a double click. */}
    {isLastStep ? (
      <Button key="save" appearance="primary" isLoading={isSaving} onClick={onSave}>
        Save review
      </Button>
    ) : (
      <Button key="next" appearance="primary" onClick={onNext}>
        Next
      </Button>
    )}
  </Inline>
);
