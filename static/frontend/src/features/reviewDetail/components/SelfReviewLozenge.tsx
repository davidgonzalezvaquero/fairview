import CheckMarkModule from '@atlaskit/icon/core/check-mark';
import Lozenge from '@atlaskit/lozenge';
import type { AssignmentStatus } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const CheckMark = atlaskitIcon(CheckMarkModule);

const LABELS: Readonly<Record<AssignmentStatus, string>> = {
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  SUBMITTED: 'Submitted',
};

export interface SelfReviewLozengeProps {
  readonly status: AssignmentStatus;
}

/** Not started grey, In progress blue, Submitted green with a check. */
export const SelfReviewLozenge = ({ status }: SelfReviewLozengeProps): ReactElement => {
  if (status === 'SUBMITTED') {
    return (
      <Lozenge appearance="success" iconBefore={CheckMark}>
        {LABELS[status]}
      </Lozenge>
    );
  }
  return (
    <Lozenge appearance={status === 'IN_PROGRESS' ? 'inprogress' : 'default'}>
      {LABELS[status]}
    </Lozenge>
  );
};
