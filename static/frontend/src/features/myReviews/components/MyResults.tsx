import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useMyResults } from '../hooks/useMyResults';
import { MyResultsTable } from './MyResultsTable';
import { PageLoading } from '../../../components/PageLoading';

export interface MyResultsProps {
  readonly api: MyResultsApi;
  readonly focusReviewId?: string;
  /** The page title when this is the whole page; a section title otherwise. */
  readonly asPageTitle?: boolean;
  /** Painted when there are no closed reviews. Nothing is painted if omitted. */
  readonly emptyMessage?: string;
  readonly onView: (reviewId: string) => void;
}

/** Nothing is painted without closed reviews. */
export const MyResults = (props: MyResultsProps): ReactElement | null => {
  const { data, error } = useMyResults(props.api);

  if (error) {
    return <SectionMessage appearance="error">Unable to load your results</SectionMessage>;
  }
  if (!data) return props.asPageTitle ? <PageLoading label="Loading your results" /> : null;
  if (data.results.length === 0) {
    if (!props.asPageTitle) return null;
    return (
      <Stack space="space.150">
        <PageHeader title="My results" />
        {props.emptyMessage && <Text>{props.emptyMessage}</Text>}
      </Stack>
    );
  }

  return (
    <Stack space="space.150">
      {props.asPageTitle ? (
        <PageHeader title="My results" />
      ) : (
        <Heading as="h2" size="small">
          My results
        </Heading>
      )}
      <MyResultsTable
        results={data.results}
        focusReviewId={props.focusReviewId}
        onView={props.onView}
      />
      {data.results.some((result) => result.peersHidden) && (
        <Text color="color.text.subtle">Peer scores show once 3 peers answer.</Text>
      )}
    </Stack>
  );
};
