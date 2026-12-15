import { Label } from '@atlaskit/form';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import TextField from '@atlaskit/textfield/text-field';
import type { ReactElement } from 'react';

export interface LabeledFieldProps {
  readonly label: string;
  readonly name: string;
  readonly value: string;
  readonly type?: 'text' | 'date';
  readonly placeholder?: string;
  readonly onChange: (value: string) => void;
  /** Marks the field as invalid for sight and for assistive technology. */
  readonly isInvalid?: boolean;
  /** Id of the element that explains the field, such as its error message. */
  readonly describedBy?: string;
}

/** TextField has no label of its own: pair it with an ADS Label so it is visible and accessible. */
export const LabeledField = ({
  label,
  name,
  value,
  type = 'text',
  onChange,
  isInvalid = false,
  describedBy,
  placeholder,
}: LabeledFieldProps): ReactElement => (
  <Stack space="space.050">
    <Label htmlFor={name}>{label}</Label>
    <TextField
      id={name}
      name={name}
      type={type}
      value={value}
      placeholder={placeholder}
      isInvalid={isInvalid}
      aria-describedby={describedBy}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  </Stack>
);
