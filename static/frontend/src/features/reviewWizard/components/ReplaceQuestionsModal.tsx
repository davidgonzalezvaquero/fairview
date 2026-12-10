import Button from '@atlaskit/button/default/button';
import ModalBody from '@atlaskit/modal-dialog/modal-body';
import ModalDialog from '@atlaskit/modal-dialog/modal-dialog';
import ModalFooter from '@atlaskit/modal-dialog/modal-footer';
import ModalHeader from '@atlaskit/modal-dialog/modal-header';
import ModalTitle from '@atlaskit/modal-dialog/modal-title';
import ModalTransition from '@atlaskit/modal-dialog/modal-transition';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { questionsCount } from './suggestionText';

export interface ReplaceQuestionsModalProps {
  readonly isOpen: boolean;
  readonly selectedCount: number;
  readonly currentCount: number;
  readonly onConfirm: () => void;
  readonly onCancel: () => void;
}

export const ReplaceQuestionsModal = ({
  isOpen,
  selectedCount,
  currentCount,
  onConfirm,
  onCancel,
}: ReplaceQuestionsModalProps): ReactElement => (
  <ModalTransition>
    {isOpen && (
      <ModalDialog onClose={onCancel} width="small">
        <ModalHeader>
          <ModalTitle>Replace current questions?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Text>
            {`The ${questionsCount(selectedCount)} you selected replace the ${questionsCount(currentCount)} in the list.`}
          </Text>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" onClick={onCancel}>
            Cancel
          </Button>
          <Button appearance="primary" onClick={onConfirm}>
            Replace
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
