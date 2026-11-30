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
import type { SubmitConfirmationState } from '../hooks/useSubmitConfirmation';

export interface SubmitReviewModalProps {
  readonly confirmation: SubmitConfirmationState;
}

export const SubmitReviewModal = ({ confirmation }: SubmitReviewModalProps): ReactElement => (
  <ModalTransition>
    {confirmation.isOpen && (
      <ModalDialog onClose={confirmation.cancel} width="small">
        <ModalHeader>
          <ModalTitle>Submit review?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.200">
            <Text>You can&apos;t edit your answers after submitting.</Text>
            {confirmation.error && (
              <SectionMessage appearance="error">{confirmation.error}</SectionMessage>
            )}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button
            appearance="subtle"
            isDisabled={confirmation.isSubmitting}
            onClick={confirmation.cancel}
          >
            Cancel
          </Button>
          <Button
            appearance="primary"
            isLoading={confirmation.isSubmitting}
            onClick={() => {
              void confirmation.confirm();
            }}
          >
            Submit
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
