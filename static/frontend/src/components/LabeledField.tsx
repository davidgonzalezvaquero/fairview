import { Label } from '@atlaskit/form';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import TextField from '@atlaskit/textfield/text-field';
import type { ReactElement } from 'react';

export interface LabeledFieldProps {
  readonly label: string;
  readonly name: string;
  readonly value: string;
  readonly type?: 'text' | 'date';
  readonly onChange: (value: string) => void;
}

/** TextField has no label of its own: pair it with an ADS Label so it is visible and accessible. */
export const LabeledField = ({
  label,
  name,
  value,
  type = 'text',
  onChange,
}: LabeledFieldProps): ReactElement => (
  <Stack space="space.050">
    <Label htmlFor={name}>{label}</Label>
    <TextField
      id={name}
      name={name}
      type={type}
      value={value}
      onChange={(event) => onChange(event.currentTarget.value)}
    />
  </Stack>
);
