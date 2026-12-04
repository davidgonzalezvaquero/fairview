import Button from '@atlaskit/button/new';
import { cssMap } from '@atlaskit/css';
import { Label } from '@atlaskit/form';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Select from '@atlaskit/select/default';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';
import { SORT_LABELS, type RatingsSortKey, type RatingsTable } from '../hooks/useRatingsTable';

const styles = cssMap({ search: { width: '240px' }, sort: { width: '180px' } });

interface SortOption {
  readonly label: string;
  readonly value: RatingsSortKey;
}

const OPTIONS: readonly SortOption[] = (Object.keys(SORT_LABELS) as RatingsSortKey[]).map(
  (value) => ({ value, label: SORT_LABELS[value] }),
);

export const RatingsToolbar = ({ table }: { readonly table: RatingsTable }): ReactElement => (
  <Inline space="space.200" alignBlock="end" shouldWrap>
    <Box xcss={styles.search}>
      <LabeledField
        label="Search users"
        name="ratings-search"
        value={table.query}
        onChange={table.setQuery}
      />
    </Box>
    <Box xcss={styles.sort}>
      <Stack space="space.050">
        <Label htmlFor="ratings-sort">Sort by</Label>
        <Select<SortOption>
          inputId="ratings-sort"
          isSearchable={false}
          options={OPTIONS}
          value={OPTIONS.find((option) => option.value === table.sortKey)}
          onChange={(option) => option && table.setSortKey(option.value)}
        />
      </Stack>
    </Box>
    <Button onClick={table.toggleDirection}>
      {table.direction === 'asc' ? 'Ascending' : 'Descending'}
    </Button>
  </Inline>
);
