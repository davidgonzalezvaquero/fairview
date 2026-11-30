import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useMyResults } from '../hooks/useMyResults';
import { MyResultsTable } from './MyResultsTable';

export interface MyResultsProps {
  readonly api: MyResultsApi;
  readonly focusReviewId?: string;
  readonly onView: (reviewId: string) => void;
}

/** Nothing is painted without closed reviews. */
export const MyResults = (props: MyResultsProps): ReactElement | null => {
  const { data, error } = useMyResults(props.api);

  if (error) {
    return <SectionMessage appearance="error">Unable to load your results</SectionMessage>;
  }
  if (!data || data.results.length === 0) return null;

  return (
    <Stack space="space.150">
      <Heading as="h2" size="medium">
        My results
      </Heading>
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
