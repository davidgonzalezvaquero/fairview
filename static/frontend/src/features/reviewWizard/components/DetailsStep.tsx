import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import TextField from '@atlaskit/textfield/text-field';
import type { ReactElement } from 'react';
import type { ReviewFormState } from '../../../types/reviewWizard';

type Field = 'name' | 'periodFrom' | 'periodTo' | 'windowOpens' | 'windowCloses';

export interface DetailsStepProps {
  readonly form: ReviewFormState;
  readonly setField: (field: Field, value: string) => void;
}

export const DetailsStep = ({ form, setField }: DetailsStepProps): ReactElement => (
  <Stack space="space.300">
    <TextField
      label="Review name"
      name="reviewName"
      value={form.name}
      onChange={(event) => setField('name', event.currentTarget.value)}
    />
    <fieldset>
      <legend>
        <Text weight="bold">Period under review</Text>
      </legend>
      <Stack space="space.100">
        <Text>
          The work people did between these dates is what gets reviewed. Rovo only suggests evidence
          from this period.
        </Text>
        <TextField
          label="From"
          name="periodFrom"
          type="date"
          value={form.periodFrom}
          onChange={(event) => setField('periodFrom', event.currentTarget.value)}
        />
        <TextField
          label="To"
          name="periodTo"
          type="date"
          value={form.periodTo}
          onChange={(event) => setField('periodTo', event.currentTarget.value)}
        />
      </Stack>
    </fieldset>
    <fieldset>
      <legend>
        <Text weight="bold">Review window</Text>
      </legend>
      <Stack space="space.100">
        <Text>
          When people can answer. Invitations are sent when you launch; the review closes
          automatically on the close date.
        </Text>
        <TextField
          label="Opens"
          name="windowOpens"
          type="date"
          value={form.windowOpens}
          onChange={(event) => setField('windowOpens', event.currentTarget.value)}
        />
        <TextField
          label="Closes"
          name="windowCloses"
          type="date"
          value={form.windowCloses}
          onChange={(event) => setField('windowCloses', event.currentTarget.value)}
        />
      </Stack>
    </fieldset>
  </Stack>
);
