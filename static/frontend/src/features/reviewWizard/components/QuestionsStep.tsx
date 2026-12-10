import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { QuestionRow } from './QuestionRow';
import { RovoQuestionsPanel } from './RovoQuestionsPanel';

const styles = cssMap({
  list: {
    display: 'grid',
    gap: token('space.100'),
    margin: token('space.0'),
    padding: token('space.0'),
    listStyleType: 'none',
  },
});

export interface QuestionsStepProps {
  readonly api: FairviewApi;
  readonly questions: readonly ReviewQuestionInput[];
  /** One stable key per question, so a row keeps its open state when it moves. */
  readonly questionKeys: readonly string[];
  /** Existing competencies to pick from; HR can also type a new one. */
  readonly competencies: readonly string[];
  readonly onQuestionChange: (index: number, patch: Partial<ReviewQuestionInput>) => void;
  readonly onAdd: () => void;
  readonly onAddMany: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onReplaceAll: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, delta: -1 | 1) => void;
}

export const QuestionsStep = ({
  api,
  questions,
  questionKeys,
  competencies,
  onQuestionChange,
  onAdd,
  onAddMany,
  onReplaceAll,
  onRemove,
  onMove,
}: QuestionsStepProps): ReactElement => (
  <Stack space="space.300">
    <RovoQuestionsPanel
      api={api}
      formQuestions={questions}
      onAdd={onAddMany}
      onReplace={onReplaceAll}
    />
    <Text>Scale 1–5</Text>
    <Box as="ol" xcss={styles.list}>
      {questions.map((question, index) => (
        <QuestionRow
          key={questionKeys[index] ?? `new-${index}`}
          question={question}
          position={index + 1}
          isFirst={index === 0}
          isLast={index === questions.length - 1}
          competencies={competencies}
          onChange={(patch) => onQuestionChange(index, patch)}
          onMove={(delta) => onMove(index, delta)}
          onRemove={() => onRemove(index)}
        />
      ))}
    </Box>
    <Button appearance="default" onClick={onAdd}>
      + Add question
    </Button>
  </Stack>
);
