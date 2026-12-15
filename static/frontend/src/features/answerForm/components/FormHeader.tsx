import Lozenge from '@atlaskit/lozenge';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { PENDING_REVIEWS_PATH } from '../../../types/sectionPaths';
import { formatShortDate } from '../utils/formatShortDate';
import { RoleLabel } from './RoleLabel';

export interface FormHeaderProps {
  readonly assessment: AssessmentFormView;
  readonly onBack: () => void;
}

/** Page header with the reviewer role, anonymity (D-03) and deadline labels. */
export const FormHeader = ({ assessment, onBack }: FormHeaderProps): ReactElement => (
  <PageHeader
    title={`Review of ${assessment.revieweeName}`}
    breadcrumbs={[{ text: 'Pending reviews', path: PENDING_REVIEWS_PATH, onClick: onBack }]}
    actions={
      <Inline space="space.100" alignBlock="center" shouldWrap>
        <RoleLabel type={assessment.type} />
        {assessment.type === 'PEER' && assessment.anonymousToName && (
          <Lozenge>{`Anonymous to ${assessment.anonymousToName}`}</Lozenge>
        )}
        <Lozenge>{`Due ${formatShortDate(assessment.deadline)}`}</Lozenge>
      </Inline>
    }
  />
);
