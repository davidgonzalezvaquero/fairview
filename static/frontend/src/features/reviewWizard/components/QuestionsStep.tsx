import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import TextField from '@atlaskit/textfield/text-field';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';

export interface QuestionsStepProps {
  readonly questions: readonly ReviewQuestionInput[];
  readonly onQuestionChange: (index: number, patch: Partial<ReviewQuestionInput>) => void;
  readonly onAdd: () => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, delta: -1 | 1) => void;
}

export const QuestionsStep = ({
  questions,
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
          <Stack space="space.100">
            <TextField
              label={`Question ${index + 1}`}
              name={`question-${index}`}
              value={question.title}
              onChange={(event) => onQuestionChange(index, { title: event.currentTarget.value })}
            />
            <TextField
              label={`Help text ${index + 1}`}
              name={`help-${index}`}
              value={question.helpText ?? ''}
              onChange={(event) => onQuestionChange(index, { helpText: event.currentTarget.value })}
            />
            <Inline space="space.100">
              <Button
                appearance="subtle"
                spacing="compact"
                isDisabled={index === 0}
                aria-label={`Move question ${index + 1} up`}
                onClick={() => onMove(index, -1)}
              >
                Move up
              </Button>
              <Button
                appearance="subtle"
                spacing="compact"
                isDisabled={index === questions.length - 1}
                aria-label={`Move question ${index + 1} down`}
                onClick={() => onMove(index, 1)}
              >
                Move down
              </Button>
              <Button
                appearance="subtle"
                spacing="compact"
                aria-label={`Remove question ${index + 1}`}
                onClick={() => onRemove(index)}
              >
                Remove
              </Button>
            </Inline>
          </Stack>
        </li>
      ))}
    </ol>
    <Button appearance="default" onClick={onAdd}>
      + Add question
    </Button>
  </Stack>
);
