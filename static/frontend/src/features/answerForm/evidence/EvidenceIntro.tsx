import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatOwner } from '../utils/formatOwner';
import { formatShortDate } from '../utils/formatShortDate';
import { EvidenceSourceLabel } from './EvidenceSourceLabel';
import type { EvidenceSuggestionsState } from './useEvidenceSuggestions';

export interface EvidenceIntroProps {
  readonly headingId: string;
  readonly assessment: AssessmentFormView;
  readonly competency: string;
  readonly suggestions: EvidenceSuggestionsState;
}

export const EvidenceIntro = (props: EvidenceIntroProps): ReactElement => {
  const { periodFrom, periodTo } = props.assessment;
  const owner = formatOwner(props.assessment, { capitalized: true });
  const [from, to] = [formatShortDate(periodFrom), formatShortDate(periodTo)];
  const { status, items, selectedByRovo } = props.suggestions;
  const isRovo = status === 'ready' && selectedByRovo && items.length > 0;
  const sentence = isRovo
    ? `${owner} work between ${from} and ${to} related to ${props.competency.toLowerCase()}.`
    : `${owner} recent work between ${from} and ${to}.`;

  return (
    <Stack space="space.100">
      {status === 'ready' && <EvidenceSourceLabel isRovo={isRovo} />}
      <Heading as="h2" size="small" id={props.headingId}>
        Evidence for this question
      </Heading>
      <Text color="color.text.subtle">
        {sentence} Tick what supports your rating. Open any item to check it.
      </Text>
    </Stack>
  );
};
