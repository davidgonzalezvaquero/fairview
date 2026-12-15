import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { PageBreadcrumbs } from '../../../components/PageBreadcrumbs';
import { REVIEWS_PATH } from '../../../types/sectionPaths';

export interface ReviewLoadErrorProps {
  readonly message: string;
  readonly onBack: () => void;
}

/** A review that cannot be shown still offers the way back to the list. */
export const ReviewLoadError = ({ message, onBack }: ReviewLoadErrorProps): ReactElement => (
  <Stack space="space.200">
    <PageBreadcrumbs
      crumbs={[{ text: 'Performance reviews', path: REVIEWS_PATH, onClick: onBack }]}
    />
    <SectionMessage appearance="error">{message}</SectionMessage>
  </Stack>
);
