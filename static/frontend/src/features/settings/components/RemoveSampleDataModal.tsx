import Button from '@atlaskit/button/default/button';
import ModalBody from '@atlaskit/modal-dialog/modal-body';
import ModalDialog from '@atlaskit/modal-dialog/modal-dialog';
import ModalFooter from '@atlaskit/modal-dialog/modal-footer';
import ModalHeader from '@atlaskit/modal-dialog/modal-header';
import ModalTitle from '@atlaskit/modal-dialog/modal-title';
import ModalTransition from '@atlaskit/modal-dialog/modal-transition';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';

export interface RemoveSampleDataModalProps {
  readonly isOpen: boolean;
  readonly onCancel: () => void;
  readonly onConfirm: () => void;
}

export const RemoveSampleDataModal = ({
  isOpen,
  onCancel,
  onConfirm,
}: RemoveSampleDataModalProps): ReactElement => (
  <ModalTransition>
    {isOpen && (
      <ModalDialog onClose={onCancel} width="small">
        <ModalHeader>
          <ModalTitle appearance="warning">Remove all sample data?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Text>
            This deletes every sample review, with its answers and summaries. Real reviews are not
            affected.
          </Text>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" onClick={onCancel}>
            Cancel
          </Button>
          <Button appearance="warning" onClick={onConfirm}>
            Remove
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
