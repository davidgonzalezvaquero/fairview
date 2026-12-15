import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { InsightsFilter, ReviewInsightsView } from '@shared/types';
import type { ReactElement } from 'react';
import { FilterSelect } from '../../../components/FilterSelect';

const styles = cssMap({ select: { width: '200px' } });

export interface InsightsFiltersProps {
  readonly options: ReviewInsightsView['filters'];
  readonly value: InsightsFilter;
  readonly onChange: (filter: InsightsFilter) => void;
}

export const InsightsFilters = (props: InsightsFiltersProps): ReactElement => {
  const { options, value, onChange } = props;
  return (
    <Inline space="space.100" shouldWrap>
      <Box xcss={styles.select}>
        <FilterSelect
          label="Team"
          allLabel="All teams"
          options={options.teams}
          value={value.teamId}
          onChange={(teamId) => onChange({ ...value, teamId })}
        />
      </Box>
      {options.projects && (
        <Box xcss={styles.select}>
          <FilterSelect
            label="Space"
            allLabel="All spaces"
            options={options.projects}
            value={value.projectKey}
            onChange={(projectKey) => onChange({ ...value, projectKey })}
          />
        </Box>
      )}
    </Inline>
  );
};
