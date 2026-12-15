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
import { formatDate } from '../../../utils/reviewFormat';
import type { CloseReviewState } from '../hooks/useCloseReview';

export interface CloseReviewModalProps {
  readonly close: CloseReviewState;
  /** `windowCloses`, only when the backend says the close is early (`closesEarly`). */
  readonly closesOn?: string;
}

export const CloseReviewModal = ({ close, closesOn }: CloseReviewModalProps): ReactElement => (
  <ModalTransition>
    {close.isOpen && (
      <ModalDialog onClose={close.cancel} width="small">
        <ModalHeader>
          <ModalTitle appearance={closesOn ? 'warning' : undefined}>
            {closesOn ? 'Close review early?' : 'Close review?'}
          </ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.200">
            {closesOn && (
              <Text>
                The review window ends on {formatDate(closesOn)}. People who haven&apos;t submitted
                won&apos;t be able to answer.
              </Text>
            )}
            <Text>This review can&apos;t be reopened.</Text>
            {close.error && <SectionMessage appearance="error">{close.error}</SectionMessage>}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" isDisabled={close.isClosing} onClick={close.cancel}>
            Cancel
          </Button>
          <Button
            appearance="primary"
            isLoading={close.isClosing}
            onClick={() => {
              void close.confirm();
            }}
          >
            Close review
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
