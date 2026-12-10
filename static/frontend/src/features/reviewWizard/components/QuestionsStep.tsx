import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import { QuestionEditor } from './QuestionEditor';

export interface QuestionsStepProps {
  readonly questions: readonly ReviewQuestionInput[];
  /** Existing competencies to pick from; HR can also type a new one. */
  readonly competencies: readonly string[];
  readonly onQuestionChange: (index: number, patch: Partial<ReviewQuestionInput>) => void;
  readonly onAdd: () => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, delta: -1 | 1) => void;
}

export const QuestionsStep = ({
  questions,
  competencies,
  onQuestionChange,
  onAdd,
  onRemove,
  onMove,
}: QuestionsStepProps): ReactElement => (
  <Stack space="space.300">
    <Text>Scale 1–5</Text>
    <ol>
      {questions.map((question, index) => (
        <li key={question.id ?? `new-${index}`}>
          <QuestionEditor
            question={question}
            position={index + 1}
            isFirst={index === 0}
            isLast={index === questions.length - 1}
            competencies={competencies}
            onChange={(patch) => onQuestionChange(index, patch)}
            onMove={(delta) => onMove(index, delta)}
            onRemove={() => onRemove(index)}
          />
        </li>
      ))}
    </ol>
    <Button appearance="default" onClick={onAdd}>
      + Add question
    </Button>
  </Stack>
);
