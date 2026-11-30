import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';

export interface ReviewLoadErrorProps {
  readonly message: string;
  readonly onBack: () => void;
}

/** A review that cannot be shown still offers the way back to the list. */
export const ReviewLoadError = ({ message, onBack }: ReviewLoadErrorProps): ReactElement => (
  <Stack space="space.200">
    <Breadcrumbs label="Breadcrumb">
      <BreadcrumbsItem text="Reviews" onClick={onBack} />
    </Breadcrumbs>
    <SectionMessage appearance="error">{message}</SectionMessage>
  </Stack>
);
