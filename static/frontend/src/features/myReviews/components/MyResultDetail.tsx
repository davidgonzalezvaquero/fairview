import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { PageHeader } from '../../../components/PageHeader';
import { PageLoading } from '../../../components/PageLoading';
import { SampleLabel } from '../../../components/SampleLabel';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useMyResultDetail } from '../hooks/useMyResultDetail';
import { MyResultBody } from './MyResultBody';

export interface MyResultDetailProps {
  readonly api: MyResultsApi;
  readonly reviewId: string;
  readonly onBack: () => void;
}

/** Detail of one closed review: own averages and counts only (D-03). */
export const MyResultDetail = (props: MyResultDetailProps): ReactElement => {
  const { data, error, isLoading } = useMyResultDetail(props.api, props.reviewId);
  const result = isLoading || error ? undefined : data;

  return (
    <Stack space="space.300">
      <PageHeader
        // Section name until the review name arrives.
        title={result?.reviewName ?? 'My results'}
        titleAfter={result?.isSample && <SampleLabel />}
        actions={
          <Button autoFocus onClick={props.onBack}>
            Back to My results
          </Button>
        }
      />
      {isLoading && <PageLoading label="Loading" />}
      {error && <SectionMessage appearance="error">Unable to load your results</SectionMessage>}
      {result && <MyResultBody result={result} />}
    </Stack>
  );
};
