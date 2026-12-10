import Button from '@atlaskit/button/default/button';
import { Label } from '@atlaskit/form';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import CreatableSelect from '@atlaskit/select/creatable-select';
import TextArea from '@atlaskit/textarea';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';

interface CompetencyOption {
  readonly label: string;
  readonly value: string;
}

export interface QuestionEditorProps {
  readonly question: ReviewQuestionInput;
  readonly position: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly competencies: readonly string[];
  readonly onChange: (patch: Partial<ReviewQuestionInput>) => void;
  readonly onMove: (delta: -1 | 1) => void;
  readonly onRemove: () => void;
}

const toOption = (name: string): CompetencyOption => ({ label: name, value: name });

export const QuestionEditor = ({
  question,
  position,
  isFirst,
  isLast,
  competencies,
  onChange,
  onMove,
  onRemove,
}: QuestionEditorProps): ReactElement => (
  <Stack space="space.100">
    <Stack space="space.050">
      <Label htmlFor={`competency-${position}`}>{`Competency ${position}`}</Label>
      <CreatableSelect<CompetencyOption>
        inputId={`competency-${position}`}
        options={competencies.map(toOption)}
        value={question.competency ? toOption(question.competency) : null}
        placeholder="Select or type a competency"
        formatCreateLabel={(input) => `Create "${input}"`}
        onChange={(option) => onChange({ competency: option?.value ?? '' })}
      />
    </Stack>
    <Stack space="space.050">
      <Label htmlFor={`question-${position}`}>{`Question ${position}`}</Label>
      <TextArea
        id={`question-${position}`}
        name={`question-${position}`}
        value={question.title}
        minimumRows={2}
        placeholder={
          question.title === '' ? 'e.g. Delivers what they commit to, on time.' : undefined
        }
        onChange={(event) => onChange({ title: event.currentTarget.value })}
      />
    </Stack>
    <LabeledField
      label={`Help text ${position}`}
      name={`help-${position}`}
      value={question.helpText ?? ''}
      placeholder="e.g. Think about commitments, deadlines and scope changes."
      onChange={(helpText) => onChange({ helpText })}
    />
    <Inline space="space.100">
      <Button
        appearance="subtle"
        spacing="compact"
        isDisabled={isFirst}
        aria-label={`Move question ${position} up`}
        onClick={() => onMove(-1)}
      >
        Move up
      </Button>
      <Button
        appearance="subtle"
        spacing="compact"
        isDisabled={isLast}
        aria-label={`Move question ${position} down`}
        onClick={() => onMove(1)}
      >
        Move down
      </Button>
      <Button
        appearance="subtle"
        spacing="compact"
        aria-label={`Remove question ${position}`}
        onClick={onRemove}
      >
        Remove
      </Button>
    </Inline>
  </Stack>
);
