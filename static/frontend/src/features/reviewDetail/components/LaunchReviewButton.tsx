import Button from '@atlaskit/button/default/button';
import type { ReactElement } from 'react';

export interface LaunchReviewButtonProps {
  /** Without a handler the button stays disabled. */
  readonly onLaunch?: () => void;
}

export const LaunchReviewButton = ({ onLaunch }: LaunchReviewButtonProps): ReactElement => (
  <Button appearance="primary" isDisabled={!onLaunch} onClick={onLaunch}>
    Launch review
  </Button>
);
