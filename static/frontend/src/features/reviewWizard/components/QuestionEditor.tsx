import { Label } from '@atlaskit/form';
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
  readonly competencies: readonly string[];
  readonly onChange: (patch: Partial<ReviewQuestionInput>) => void;
}

const toOption = (name: string): CompetencyOption => ({ label: name, value: name });

/** The three fields of a question. Order and removal live in `QuestionRow`. */
export const QuestionEditor = ({
  question,
  position,
  competencies,
  onChange,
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
  </Stack>
);
