import Button from '@atlaskit/button/default/button';
import type { ReactElement } from 'react';

export interface CloseReviewButtonProps {
  readonly onClose: () => void;
}

export const CloseReviewButton = ({ onClose }: CloseReviewButtonProps): ReactElement => (
  <Button appearance="primary" onClick={onClose}>
    Close review
  </Button>
);
