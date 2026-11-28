import Button from '@atlaskit/button/default/button';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import Tab from '@atlaskit/tabs/tab';
import TabList from '@atlaskit/tabs/tab-list';
import TabPanel from '@atlaskit/tabs/tab-panel';
import Tabs from '@atlaskit/tabs/tabs';
import { useEffect, useState, type ReactElement } from 'react';
import type { FairviewApi } from '../../ports/FairviewApi';
import type { ReviewLaunchApi } from '../../ports/ReviewLaunchApi';
import { useReviewDetail } from '../reviews/hooks/useReviewDetail';
import { DetailsTab } from './components/DetailsTab';
import { DraftInsights } from './components/DraftInsights';
import { LaunchReviewModal } from './components/LaunchReviewModal';
import { PeopleTab } from './components/PeopleTab';
import { ReviewHeader } from './components/ReviewHeader';
import { TabContent } from './components/TabContent';
import { useLaunchReview } from './hooks/useLaunchReview';

export interface ReviewDetailProps {
  readonly api: FairviewApi;
  readonly reviewId: string;
  readonly onBack: () => void;
  readonly onEdit: (id: string) => void;
  /** Without it, Launch review stays disabled. */
  readonly launchApi?: ReviewLaunchApi;
}

export const ReviewDetail = ({
  api,
  reviewId,
  onBack,
  onEdit,
  launchApi,
}: ReviewDetailProps): ReactElement => {
  const { review, error, isLoading, applyReview, removePeer } = useReviewDetail(api, reviewId);
  const launch = useLaunchReview(launchApi, reviewId, applyReview);
  const [selected, setSelected] = useState(0);
  const reviewIdLoaded = review?.id;
  const reviewStatus = review?.status;

  useEffect(() => {
    if (!reviewIdLoaded || !reviewStatus) return;
    setSelected(reviewStatus === 'DRAFT' ? 1 : 0);
  }, [reviewIdLoaded, reviewStatus]);

  if (isLoading) return <Spinner label="Loading review" />;
  if (error) return <SectionMessage appearance="error">{error}</SectionMessage>;
  if (!review) return <SectionMessage appearance="error">Review not found</SectionMessage>;

  const isDraft = review.status === 'DRAFT';
  const onLaunch = launchApi ? launch.open : undefined;

  return (
    <Stack space="space.300">
      <ReviewHeader review={review} onBack={onBack} onLaunch={onLaunch} />
      <Tabs id={`review-${review.id}`} selected={selected} onChange={(index) => setSelected(index)}>
        <TabList>
          <Tab>Insights</Tab>
          <Tab>People</Tab>
          <Tab>Details</Tab>
        </TabList>
        <TabPanel>
          <TabContent>
            {isDraft && <DraftInsights onLaunch={onLaunch} />}
            {review.status === 'OPEN' && <Text weight="bold">No insights yet</Text>}
            {review.status === 'CLOSED' && <Box />}
          </TabContent>
        </TabPanel>
        <TabPanel>
          <TabContent>
            <PeopleTab
              people={review.people}
              completion={review.completion}
              showKpis={isDraft}
              canRemovePeers={isDraft}
              onRemovePeer={(assignmentId) => {
                void removePeer(assignmentId);
              }}
            />
          </TabContent>
        </TabPanel>
        <TabPanel>
          <TabContent>
            <Stack space="space.200">
              <DetailsTab review={review} />
              {isDraft && <Button onClick={() => onEdit(review.id)}>Edit details</Button>}
            </Stack>
          </TabContent>
        </TabPanel>
      </Tabs>
      <LaunchReviewModal launch={launch} />
    </Stack>
  );
};
