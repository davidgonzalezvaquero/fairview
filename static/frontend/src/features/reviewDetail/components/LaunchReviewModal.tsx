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
import type { LaunchReviewState } from '../hooks/useLaunchReview';

export interface LaunchReviewModalProps {
  readonly launch: LaunchReviewState;
}

export const LaunchReviewModal = ({ launch }: LaunchReviewModalProps): ReactElement => (
  <ModalTransition>
    {launch.isOpen && (
      <ModalDialog onClose={launch.cancel} width="small">
        <ModalHeader>
          <ModalTitle>Launch review?</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <Stack space="space.200">
            <Text>Reviews will appear in My reviews. This can&apos;t be undone.</Text>
            {launch.error && <SectionMessage appearance="error">{launch.error}</SectionMessage>}
          </Stack>
        </ModalBody>
        <ModalFooter>
          <Button appearance="subtle" isDisabled={launch.isLaunching} onClick={launch.cancel}>
            Cancel
          </Button>
          <Button
            appearance="primary"
            isLoading={launch.isLaunching}
            onClick={() => {
              void launch.confirm();
            }}
          >
            Launch review
          </Button>
        </ModalFooter>
      </ModalDialog>
    )}
  </ModalTransition>
);
