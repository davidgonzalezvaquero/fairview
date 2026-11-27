import Lozenge from '@atlaskit/lozenge';
import type { ReviewStatus } from '@shared/types';
import type { ReactElement } from 'react';
import { statusLabel } from '../features/reviews/utils/format';

const APPEARANCE = {
  DRAFT: 'default',
  OPEN: 'inprogress',
  CLOSED: 'success',
} as const satisfies Record<ReviewStatus, 'default' | 'inprogress' | 'success'>;

export interface StatusLozengeProps {
  readonly status: ReviewStatus;
}

export const StatusLozenge = ({ status }: StatusLozengeProps): ReactElement => (
  <Lozenge appearance={APPEARANCE[status]}>{statusLabel(status)}</Lozenge>
);
