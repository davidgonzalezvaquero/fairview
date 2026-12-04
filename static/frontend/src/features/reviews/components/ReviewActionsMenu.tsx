import { IconButton } from '@atlaskit/button/new';
import { DropdownMenu } from '@atlaskit/dropdown-menu/dropdown-menu';
import { DropdownItem } from '@atlaskit/dropdown-menu/dropdown-item';
import { DropdownItemGroup } from '@atlaskit/dropdown-menu/dropdown-item-group';
import ShowMoreModule from '@atlaskit/icon/core/show-more-horizontal';
import type { ReviewSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { useCallback } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import type { InsightsApi } from '../../../ports/InsightsApi';
import type { ReviewDeleteApi } from '../../../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../../../ports/ReviewLaunchApi';
import { CloseReviewModal } from '../../reviewDetail/components/CloseReviewModal';
import { DeleteReviewModal } from '../../reviewDetail/components/DeleteReviewModal';
import { LaunchReviewModal } from '../../reviewDetail/components/LaunchReviewModal';
import { useCloseReview } from '../../reviewDetail/hooks/useCloseReview';
import { useDeleteReview } from '../../reviewDetail/hooks/useDeleteReview';
import { useLaunchReview } from '../../reviewDetail/hooks/useLaunchReview';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const ShowMoreIcon = atlaskitIcon(ShowMoreModule);

export interface ReviewActionsMenuProps {
  readonly review: ReviewSummaryView;
  readonly api: FairviewApi;
  readonly launchApi: ReviewLaunchApi;
  readonly deleteApi: ReviewDeleteApi;
  readonly insightsApi: InsightsApi;
  /** Called after a launch, close or delete, so the list is read again. */
  readonly onChanged: () => void;
}

/** The "More actions" menu of one row. Closed reviews have none. */
export const ReviewActionsMenu = ({
  review,
  api,
  launchApi,
  deleteApi,
  insightsApi,
  onChanged,
}: ReviewActionsMenuProps): ReactElement | null => {
  const refresh = useCallback(() => onChanged(), [onChanged]);
  const loadReview = useCallback(() => api.getReview({ id: review.id }), [api, review.id]);
  const launch = useLaunchReview(launchApi, review.id, refresh);
  const close = useCloseReview(insightsApi, review.id, refresh, loadReview);
  const remove = useDeleteReview(deleteApi, review.id, refresh);

  if (review.status === 'CLOSED') return null;

  return (
    <>
      <DropdownMenu<HTMLButtonElement>
        shouldRenderToParent
        trigger={({ triggerRef, ...triggerProps }) => (
          <IconButton
            {...triggerProps}
            ref={triggerRef}
            icon={(iconProps) => <ShowMoreIcon {...iconProps} label="" />}
            label="More actions"
            appearance="subtle"
            spacing="compact"
          />
        )}
      >
        <DropdownItemGroup>
          {review.status === 'DRAFT' ? (
            <>
              <DropdownItem onClick={launch.open}>Launch review</DropdownItem>
              <DropdownItem onClick={remove.open}>Delete</DropdownItem>
            </>
          ) : (
            <DropdownItem onClick={close.open}>Close review</DropdownItem>
          )}
        </DropdownItemGroup>
      </DropdownMenu>
      <LaunchReviewModal
        launch={launch}
        opensOn={review.launchesEarly ? review.windowOpens : undefined}
      />
      <CloseReviewModal
        close={close}
        closesOn={review.closesEarly ? review.windowCloses : undefined}
      />
      <DeleteReviewModal reviewName={review.name} remove={remove} />
    </>
  );
};
