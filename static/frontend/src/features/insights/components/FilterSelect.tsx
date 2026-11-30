import Select from '@atlaskit/select/default';
import type { FilterOptionView } from '@shared/types';
import type { ReactElement } from 'react';

export interface FilterSelectProps {
  /** Accessible name; the visible text is the selected option. */
  readonly label: string;
  readonly allLabel: string;
  readonly options: readonly FilterOptionView[];
  readonly value?: string;
  readonly onChange: (id: string | undefined) => void;
}

interface Option {
  readonly label: string;
  readonly value: string;
}

export const FilterSelect = (props: FilterSelectProps): ReactElement => {
  const options: Option[] = [
    { label: props.allLabel, value: '' },
    ...props.options.map((option) => ({ label: option.name, value: option.id })),
  ];

  return (
    <Select<Option>
      aria-label={props.label}
      spacing="compact"
      isSearchable={false}
      options={options}
      value={options.find((option) => option.value === (props.value ?? ''))}
      onChange={(option) => props.onChange(option?.value || undefined)}
    />
  );
};
