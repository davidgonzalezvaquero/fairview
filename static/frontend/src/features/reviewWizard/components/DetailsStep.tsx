import { cssMap } from '@atlaskit/css';
import DatePicker from '@atlaskit/datetime-picker/date-picker';
import { Label } from '@atlaskit/form';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';
import type { ReviewFormState } from '../../../types/reviewWizard';

const styles = cssMap({
  // Fixed-width fields that wrap on narrow screens instead of stretching.
  datePair: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, 200px)',
    gap: token('space.150'),
  },
});

type Field = 'name' | 'periodFrom' | 'periodTo' | 'windowOpens' | 'windowCloses';

export interface DetailsStepProps {
  readonly form: ReviewFormState;
  readonly setField: (field: Field, value: string) => void;
}

export const DetailsStep = ({ form, setField }: DetailsStepProps): ReactElement => {
  // ADS DatePicker (decision P-5): same `YYYY-MM-DD` value as before, shown as `Jan 1, 2027`
  // whatever the browser language, as in the wireframe.
  const dateField = (field: Exclude<Field, 'name'>, label: string): ReactElement => (
    <Stack space="space.050">
      <Label htmlFor={field}>{label}</Label>
      <DatePicker
        id={field}
        name={field}
        value={form[field]}
        dateFormat="MMM D, YYYY"
        locale="en-US"
        clearControlLabel={`Clear ${label}`}
        onChange={(value) => setField(field, value)}
      />
    </Stack>
  );

  return (
    <Stack space="space.300">
      <LabeledField
        label="Review name"
        name="reviewName"
        value={form.name}
        placeholder="e.g. Q1 2027 Engineering review"
        onChange={(value) => setField('name', value)}
      />
      <fieldset>
        <legend>
          <Text weight="bold">Period under review</Text>
        </legend>
        <Stack space="space.100">
          <Text>
            The work people did between these dates is what gets reviewed. Rovo only suggests
            evidence from this period.
          </Text>
          <Box xcss={styles.datePair}>
            {dateField('periodFrom', 'From')}
            {dateField('periodTo', 'To')}
          </Box>
        </Stack>
      </fieldset>
      <fieldset>
        <legend>
          <Text weight="bold">Review window</Text>
        </legend>
        <Stack space="space.100">
          <Text>When people can answer. The review closes automatically on the close date.</Text>
          <Box xcss={styles.datePair}>
            {dateField('windowOpens', 'Opens')}
            {dateField('windowCloses', 'Closes')}
          </Box>
        </Stack>
      </fieldset>
    </Stack>
  );
};
