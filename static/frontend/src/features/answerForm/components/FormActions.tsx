import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import type { FormNavigation } from '../hooks/useFormNavigation';
import type { SaveState } from '../use-cases/createAnswerSaver';

const STATUS_TEXT = { idle: '', saving: 'Saving…', saved: 'Saved', error: '' } as const;

export interface FormActionsProps {
  readonly navigation: FormNavigation;
  readonly isLast: boolean;
  readonly saveState: SaveState;
}

export const FormActions = ({ navigation, isLast, saveState }: FormActionsProps): ReactElement => (
  <Inline space="space.200" spread="space-between" alignBlock="center">
    <Button onClick={navigation.previous} isDisabled={navigation.isBusy || navigation.index === 0}>
      Previous
    </Button>
    <Inline space="space.100" alignBlock="center">
      <div role="status">
        <Text size="small" color="color.text.subtle">
          {STATUS_TEXT[saveState.kind]}
        </Text>
      </div>
      <Button onClick={navigation.save} isDisabled={navigation.isBusy}>
        Save
      </Button>
      <Button
        appearance="primary"
        onClick={isLast ? navigation.submit : navigation.next}
        isDisabled={navigation.isBusy}
      >
        {isLast ? 'Submit' : 'Next question'}
      </Button>
    </Inline>
  </Inline>
);
