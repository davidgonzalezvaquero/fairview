import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { SampleLabel } from '../../../components/SampleLabel';
import type { MyResultsApi } from '../../../ports/MyResultsApi';
import { useMyResultDetail } from '../hooks/useMyResultDetail';
import { MyResultBody } from './MyResultBody';
import { PageLoading } from '../../../components/PageLoading';

export interface MyResultDetailProps {
  readonly api: MyResultsApi;
  readonly reviewId: string;
  readonly onBack: () => void;
}

export const MyResultDetail = (props: MyResultDetailProps): ReactElement => {
  const { data, error, isLoading } = useMyResultDetail(props.api, props.reviewId);
  const result = isLoading || error ? undefined : data;

  return (
    <Stack space="space.300">
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        {/* Section name until the review name arrives. */}
        <Inline space="space.150" alignBlock="center" shouldWrap>
          <Heading as="h1" size="large">
            {result?.reviewName ?? 'My results'}
          </Heading>
          {result?.isSample && <SampleLabel />}
        </Inline>
        <Button autoFocus onClick={props.onBack}>
          Back to My results
        </Button>
      </Inline>
      {isLoading && <PageLoading label="Loading" />}
      {error && <SectionMessage appearance="error">Unable to load your results</SectionMessage>}
      {result && <MyResultBody result={result} />}
    </Stack>
  );
};
