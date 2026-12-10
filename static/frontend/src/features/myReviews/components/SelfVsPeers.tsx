import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { MyResultQuestionView } from '@shared/types';
import type { ReactElement } from 'react';
import { SectionCard } from '../../insights/components/SectionCard';
import { RatingBar } from './RatingBar';

export interface SelfVsPeersProps {
  readonly questions: readonly MyResultQuestionView[];
}

export const SelfVsPeers = ({ questions }: SelfVsPeersProps): ReactElement => (
  <SectionCard title="Self vs Peers">
    <Stack space="space.200">
      {questions.map((question) => (
        <Stack key={question.questionId} space="space.050">
          <Text size="small" color="color.text.subtle">
            {question.competency}
          </Text>
          <Heading as="h3" size="xxsmall">
            {question.order}. {question.title}
          </Heading>
          <RatingBar role="SELF" label="Self" value={question.selfRating} />
          <RatingBar role="PEER" label="Peers avg" value={question.peersAverage} />
        </Stack>
      ))}
    </Stack>
  </SectionCard>
);
