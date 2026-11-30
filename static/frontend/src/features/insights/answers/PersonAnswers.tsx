import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { PersonSummaryView } from '@shared/types';
import { useCallback, type ReactElement, type ReactNode } from 'react';
import type { InsightsApi } from '../../../ports/InsightsApi';
import { useRemoteResult } from '../hooks/useRemoteResult';
import { AnswersBody } from './AnswersBody';
import { AnswersHeader } from './AnswersHeader';

export interface PersonAnswersProps {
  readonly api: InsightsApi;
  readonly reviewId: string;
  readonly personKey: string;
  readonly onBack: () => void;
  readonly renderSummary?: (summary: PersonSummaryView) => ReactNode;
}

export const PersonAnswers = (props: PersonAnswersProps): ReactElement => {
  const { api, reviewId, personKey } = props;
  const load = useCallback(
    () => api.getPersonAnswers({ reviewId, personKey }),
    [api, reviewId, personKey],
  );
  const { data, error, isLoading } = useRemoteResult(load, 'Unable to load the answers');
  const person = isLoading || error ? undefined : data;

  return (
    <Stack space="space.200">
      <AnswersHeader
        person={person}
        action={
          <Button autoFocus onClick={props.onBack}>
            Back to insights
          </Button>
        }
      />
      {isLoading && <Spinner label="Loading answers" />}
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {person && <AnswersBody person={person} renderSummary={props.renderSummary} />}
    </Stack>
  );
};
