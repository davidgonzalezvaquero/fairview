import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import Tab from '@atlaskit/tabs/tab';
import TabList from '@atlaskit/tabs/tab-list';
import TabPanel from '@atlaskit/tabs/tab-panel';
import Tabs from '@atlaskit/tabs/tabs';
import { useEffect, useState, type ReactElement } from 'react';
import { StatusLozenge } from '../../components/StatusLozenge';
import type { FairviewApi } from '../../ports/FairviewApi';
import { useReviewDetail } from '../reviews/hooks/useReviewDetail';
import { DetailsTab } from './components/DetailsTab';
import { DraftInsights } from './components/DraftInsights';
import { PeopleTab } from './components/PeopleTab';
import { TabContent } from './components/TabContent';

export interface ReviewDetailProps {
  readonly api: FairviewApi;
  readonly reviewId: string;
  readonly onBack: () => void;
  readonly onEdit: (id: string) => void;
}

export const ReviewDetail = ({
  api,
  reviewId,
  onBack,
  onEdit,
}: ReviewDetailProps): ReactElement => {
  const { review, error, isLoading, removePeer } = useReviewDetail(api, reviewId);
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
  const share = (): void => {
    const clipboard = navigator.clipboard;
    if (!clipboard) return;
    void clipboard.writeText(window.location.href).catch(() => undefined);
  };

  return (
    <Stack space="space.300">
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
            {/* TODO(FV-2): enable when launch changes the status to Open and sends invitations. */}
            <Button appearance="primary" isDisabled>
              Launch review
            </Button>
          </Inline>
        </Inline>
        {isDraft && (
          <Text color="color.text.subtle">
            Launch emails each person their self-review, plus one email for every peer review they
            were assigned.
          </Text>
        )}
      </Stack>
      <Tabs id={`review-${review.id}`} selected={selected} onChange={(index) => setSelected(index)}>
        <TabList>
          <Tab>Insights</Tab>
          <Tab>People</Tab>
          <Tab>Details</Tab>
        </TabList>
        <TabPanel>
          <TabContent>{isDraft ? <DraftInsights /> : <Box />}</TabContent>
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
    </Stack>
  );
};
