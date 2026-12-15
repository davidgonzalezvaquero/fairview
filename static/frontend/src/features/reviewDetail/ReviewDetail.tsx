import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Tab from '@atlaskit/tabs/tab';
import TabList from '@atlaskit/tabs/tab-list';
import TabPanel from '@atlaskit/tabs/tab-panel';
import Tabs from '@atlaskit/tabs/tabs';
import type { InsightsFilter } from '@shared/types';
import { useCallback, useEffect, useState, type ReactElement } from 'react';
import type { FairviewApi } from '../../ports/FairviewApi';
import type { InsightsApi } from '../../ports/InsightsApi';
import type { ReviewDeleteApi } from '../../ports/ReviewDeleteApi';
import type { ReviewLaunchApi } from '../../ports/ReviewLaunchApi';
import { InsightsTab } from '../insights/InsightsTab';
import { useReviewDetail } from '../reviews/hooks/useReviewDetail';
import { DeleteReviewModal } from './components/DeleteReviewModal';
import { EditDetailsButton } from './components/EditDetailsButton';
import { CloseReviewModal } from './components/CloseReviewModal';
import { DetailsTab } from './components/DetailsTab';
import { DraftInsights } from './components/DraftInsights';
import { LaunchReviewModal } from './components/LaunchReviewModal';
import { PeopleTab } from './components/PeopleTab';
import { ReviewLoadError } from './components/ReviewLoadError';
import { ReviewHeader } from './components/ReviewHeader';
import { TabContent } from './components/TabContent';
import { useCloseReview } from './hooks/useCloseReview';
import { useDeleteReview } from './hooks/useDeleteReview';
import { useLaunchReview } from './hooks/useLaunchReview';
import { useManagerAssignment } from './hooks/useManagerAssignment';
import { PageLoading } from '../../components/PageLoading';

const INSIGHTS_TAB = 0;
const PEOPLE_TAB = 1;

export interface ReviewDetailProps {
  readonly api: FairviewApi;
  readonly insightsApi: InsightsApi;
  readonly reviewId: string;
  readonly onBack: () => void;
  readonly onEdit: (id: string) => void;
  /** `View answers`: the person page replaces this one (D-05). */
  readonly onOpenAnswers: (personKey: string, filter: InsightsFilter) => void;
  readonly initialFilter?: InsightsFilter;
  readonly focusPersonKey?: string;
  /** Without it, Launch review stays disabled. */
  readonly launchApi?: ReviewLaunchApi;
  /** Draft only: Delete in the header (improvement proposals, block 03). */
  readonly deleteApi?: ReviewDeleteApi;
  /** After a Draft is deleted; the page goes back to the list. */
  readonly onDeleted?: () => void;
}

export const ReviewDetail = ({
  api,
  insightsApi,
  reviewId,
  onBack,
  onEdit,
  launchApi,
  onOpenAnswers,
  initialFilter,
  focusPersonKey,
  deleteApi,
  onDeleted,
}: ReviewDetailProps): ReactElement => {
  const { review, error, isLoading, applyReview, removePeer } = useReviewDetail(api, reviewId);
  const launch = useLaunchReview(launchApi, reviewId, applyReview);
  const loadReview = useCallback(() => api.getReview({ id: reviewId }), [api, reviewId]);
  const manager = useManagerAssignment(api, reviewId, applyReview);
  const close = useCloseReview(insightsApi, reviewId, applyReview, loadReview);
  const remove = useDeleteReview(deleteApi, reviewId, () => onDeleted?.());
  const [selected, setSelected] = useState(INSIGHTS_TAB);
  const reviewIdLoaded = review?.id;
  const reviewStatus = review?.status;

  useEffect(() => {
    if (!reviewIdLoaded || !reviewStatus) return;
    // A Draft has no results yet, so it opens on People.
    setSelected(reviewStatus === 'DRAFT' ? PEOPLE_TAB : INSIGHTS_TAB);
  }, [reviewIdLoaded, reviewStatus]);

  if (isLoading) return <PageLoading label="Loading review" />;
  if (error || !review) {
    return <ReviewLoadError message={error ?? 'Review not found'} onBack={onBack} />;
  }

  const isDraft = review.status === 'DRAFT';
  const onLaunch = launchApi ? launch.open : undefined;

  return (
    <Stack space="space.300">
      <ReviewHeader
        review={review}
        onBack={onBack}
        onDelete={deleteApi ? remove.open : undefined}
        onLaunch={onLaunch}
        onClose={close.open}
      />
      <Tabs id={`review-${review.id}`} selected={selected} onChange={(index) => setSelected(index)}>
        <TabList>
          <Tab>Insights</Tab>
          <Tab>People</Tab>
          <Tab>Details</Tab>
        </TabList>
        <TabPanel>
          <TabContent>
            {isDraft ? (
              <DraftInsights onLaunch={onLaunch} />
            ) : (
              <InsightsTab
                api={insightsApi}
                reviewId={review.id}
                initialFilter={initialFilter}
                focusPersonKey={focusPersonKey}
                onViewAnswers={onOpenAnswers}
              />
            )}
          </TabContent>
        </TabPanel>
        <TabPanel>
          <TabContent>
            <PeopleTab
              people={review.people}
              summary={review.peopleSummary}
              isDraft={isDraft}
              manager={manager}
              onRemovePeer={(assignmentId) => {
                void removePeer(assignmentId);
              }}
            />
          </TabContent>
        </TabPanel>
        <TabPanel>
          <TabContent>
            <Stack space="space.200">
              {review.status !== 'CLOSED' && (
                <Inline alignInline="end">
                  <EditDetailsButton isLocked={!isDraft} onEdit={() => onEdit(review.id)} />
                </Inline>
              )}
              <DetailsTab review={review} />
            </Stack>
          </TabContent>
        </TabPanel>
      </Tabs>
      <LaunchReviewModal
        launch={launch}
        opensOn={review.launchesEarly ? review.windowOpens : undefined}
      />
      <CloseReviewModal
        close={close}
        closesOn={review.closesEarly ? review.windowCloses : undefined}
      />
      <DeleteReviewModal reviewName={review.name} remove={remove} />
    </Stack>
  );
};
