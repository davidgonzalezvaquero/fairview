import Select from '@atlaskit/select/default';
import type { CrossPeriodRange } from '@shared/types';
import type { ReactElement } from 'react';
import { RANGE_LABEL } from '../utils/format';

interface Option {
  readonly label: string;
  readonly value: CrossPeriodRange;
}

const OPTIONS: readonly Option[] = [
  { label: RANGE_LABEL.LAST_3_REVIEWS, value: 'LAST_3_REVIEWS' },
  { label: RANGE_LABEL.LAST_2_YEARS, value: 'LAST_2_YEARS' },
];

export interface RangeSelectProps {
  readonly value: CrossPeriodRange;
  readonly onChange: (range: CrossPeriodRange) => void;
}

export const RangeSelect = ({ value, onChange }: RangeSelectProps): ReactElement => (
  <Select<Option>
    aria-label="Period"
    spacing="compact"
    isSearchable={false}
    options={OPTIONS}
    value={OPTIONS.find((option) => option.value === value)}
    onChange={(option) => {
      if (option) onChange(option.value);
    }}
  />
);
