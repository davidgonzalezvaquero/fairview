import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { CrossPeriodFilter, FilterOptionView } from '@shared/types';
import type { ReactElement } from 'react';
import { FilterSelect } from '../../insights/components/FilterSelect';
import { RangeSelect } from './RangeSelect';

const styles = cssMap({ select: { width: '200px' } });

export interface CrossPeriodFiltersProps {
  readonly teams: readonly FilterOptionView[];
  readonly value: CrossPeriodFilter;
  readonly onChange: (filter: CrossPeriodFilter) => void;
}

export const CrossPeriodFilters = (props: CrossPeriodFiltersProps): ReactElement => {
  const { teams, value, onChange } = props;
  return (
    <Inline space="space.100" shouldWrap>
      <Box xcss={styles.select}>
        <RangeSelect value={value.range} onChange={(range) => onChange({ ...value, range })} />
      </Box>
      <Box xcss={styles.select}>
        <FilterSelect
          label="Team"
          allLabel="All teams"
          options={teams}
          value={value.teamId}
          onChange={(teamId) => onChange({ range: value.range, ...(teamId ? { teamId } : {}) })}
        />
      </Box>
    </Inline>
  );
};
