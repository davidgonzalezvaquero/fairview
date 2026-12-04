import Button from '@atlaskit/button/default/button';
import ModalBody from '@atlaskit/modal-dialog/modal-body';
import ModalDialog from '@atlaskit/modal-dialog/modal-dialog';
import ModalFooter from '@atlaskit/modal-dialog/modal-footer';
import ModalHeader from '@atlaskit/modal-dialog/modal-header';
import ModalTitle from '@atlaskit/modal-dialog/modal-title';
import ModalTransition from '@atlaskit/modal-dialog/modal-transition';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import type { DeleteReviewState } from '../hooks/useDeleteReview';

export interface DeleteReviewModalProps {
  readonly reviewName: string;
  readonly remove: DeleteReviewState;
}

/** Texts from the improvement proposals (block 02). */
export const DeleteReviewModal = ({ reviewName, remove }: DeleteReviewModalProps): ReactElement => (
  <ModalTransition>
    {remove.isOpen && (
      <ModalDialog onClose={remove.cancel} width="small">
        <ModalHeader>
          <ModalTitle appearance="danger">Delete “{reviewName}”?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.200">
            <Text>This review and its people and questions will be permanently deleted.</Text>
            {remove.error && <SectionMessage appearance="error">{remove.error}</SectionMessage>}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" isDisabled={remove.isDeleting} onClick={remove.cancel}>
            Cancel
          </Button>
          <Button
            appearance="danger"
            isLoading={remove.isDeleting}
            onClick={() => {
              void remove.confirm();
            }}
          >
            Delete
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
