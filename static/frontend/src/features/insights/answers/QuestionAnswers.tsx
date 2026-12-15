import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonQuestionAnswersView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatValue } from '../../../utils/metricFormat';
import { AnswerChip } from './AnswerChip';
import { AnswerComment } from './AnswerComment';
import { SelfEvidenceLinks } from './SelfEvidenceLinks';

export interface QuestionAnswersProps {
  readonly question: PersonQuestionAnswersView;
}

export const QuestionAnswers = ({ question }: QuestionAnswersProps): ReactElement => (
  <Stack space="space.100">
    <Inline space="space.100" spread="space-between" alignBlock="center">
      <Stack space="space.025">
        <Text size="small" color="color.text.subtle">
          {question.competency}
        </Text>
        <Heading as="h2" size="small">
          {question.order}. {question.title}
        </Heading>
      </Stack>
      {question.peersAverage !== null && (
        <Text size="small" color="color.text.subtle">
          Peers avg {formatValue(question.peersAverage)}
        </Text>
      )}
    </Inline>
    <Inline space="space.100" shouldWrap>
      {question.selfRating !== null && (
        <AnswerChip role="SELF" label="Self" rating={question.selfRating} />
      )}
      {question.peers.map((peer) => (
        <AnswerChip
          key={peer.label}
          role="PEER"
          label={`Peer ${peer.label}`}
          rating={peer.rating}
        />
      ))}
    </Inline>
    {(question.selfComment || question.selfEvidence.length > 0) && (
      <AnswerComment label="Self" comment={question.selfComment}>
        <SelfEvidenceLinks evidence={question.selfEvidence} />
      </AnswerComment>
    )}
    {question.peers.map(
      (peer) =>
        peer.comment && (
          <AnswerComment key={peer.label} label={`Peer ${peer.label}`} comment={peer.comment} />
        ),
    )}
    {question.peerAnswersWithEvidence !== null && (
      <Text size="small" color="color.text.subtle">
        {question.peerAnswersWithEvidence} of 3 peer answers include evidence
      </Text>
    )}
  </Stack>
);
