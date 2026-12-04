import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import Heading from '@atlaskit/heading/heading';
import Lozenge from '@atlaskit/lozenge';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatShortDate } from '../utils/formatShortDate';
import { RoleLabel } from './RoleLabel';

export interface FormHeaderProps {
  readonly assessment: AssessmentFormView;
  readonly onBack: () => void;
}

export const FormHeader = ({ assessment, onBack }: FormHeaderProps): ReactElement => (
  <Stack space="space.100">
    <Breadcrumbs label="Breadcrumb">
      <BreadcrumbsItem text="Pending reviews" onClick={onBack} />
      <BreadcrumbsItem text={assessment.revieweeName} />
    </Breadcrumbs>
    <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
      <Heading as="h1" size="large">
        Review of {assessment.revieweeName}
      </Heading>
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <RoleLabel type={assessment.type} />
        {assessment.type === 'PEER' && assessment.anonymousToName && (
          <Lozenge>{`Anonymous to ${assessment.anonymousToName}`}</Lozenge>
        )}
        <Lozenge>{`Due ${formatShortDate(assessment.deadline)}`}</Lozenge>
      </Inline>
    </Inline>
  </Stack>
);
