import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReviewDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { StatusLozenge } from '../../../components/StatusLozenge';
import { LaunchReviewButton } from './LaunchReviewButton';

export interface ReviewHeaderProps {
  readonly review: ReviewDetailView;
  readonly onBack: () => void;
  readonly onLaunch?: () => void;
}

const share = (): void => {
  const clipboard = navigator.clipboard;
  if (!clipboard) return;
  void clipboard.writeText(window.location.href).catch(() => undefined);
};

export const ReviewHeader = ({ review, onBack, onLaunch }: ReviewHeaderProps): ReactElement => (
  <Stack space="space.100">
    <Breadcrumbs label="Breadcrumb">
      <BreadcrumbsItem text="Reviews" onClick={onBack} />
      <BreadcrumbsItem text={review.name} />
    </Breadcrumbs>
    <Inline space="space.200" spread="space-between" alignBlock="center">
      <Inline space="space.150" alignBlock="center">
        <Heading as="h1" size="large">
          {review.name}
        </Heading>
        <StatusLozenge status={review.status} />
      </Inline>
      <Inline space="space.100">
        <Button onClick={share}>Share</Button>
        {review.status === 'DRAFT' && <LaunchReviewButton onLaunch={onLaunch} />}
      </Inline>
    </Inline>
  </Stack>
);
