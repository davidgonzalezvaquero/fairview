import { cssMap } from '@atlaskit/css';
import { Label } from '@atlaskit/form';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Select from '@atlaskit/select/default';
import { token } from '@atlaskit/tokens';
import type { ReviewStatus } from '@shared/types';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';
import { TextLink } from '../../../components/TextLink';
import type { ReviewListState } from '../hooks/useReviewList';
import { STATUS_ORDER } from '../utils/reviewList';

const styles = cssMap({
  search: { width: '240px' },
  status: { minWidth: '240px' },
  // Lines the link up with the text of the fields beside it.
  clear: { paddingBlockEnd: token('space.100') },
});

const STATUS_LABEL: Record<ReviewStatus, string> = {
  DRAFT: 'Draft',
  OPEN: 'Open',
  CLOSED: 'Closed',
};

interface StatusOption {
  readonly value: ReviewStatus;
  readonly label: string;
}

const OPTIONS: readonly StatusOption[] = STATUS_ORDER.map((value) => ({
  value,
  label: STATUS_LABEL[value],
}));

export const ReviewFilters = ({ list }: { readonly list: ReviewListState }): ReactElement => (
  <Inline space="space.150" alignBlock="end" shouldWrap>
    <Box xcss={styles.search}>
      <LabeledField
        label="Search reviews"
        name="reviews-search"
        value={list.query}
        onChange={list.setQuery}
      />
    </Box>
    <Box xcss={styles.status}>
      <Stack space="space.050">
        <Label htmlFor="reviews-status">Status</Label>
        <Select<StatusOption, true>
          inputId="reviews-status"
          isMulti
          isSearchable={false}
          placeholder=""
          options={OPTIONS}
          value={OPTIONS.filter((option) => list.statuses.includes(option.value))}
          onChange={(selected) => list.setStatuses(selected.map((option) => option.value))}
        />
      </Stack>
    </Box>
    {list.isFiltered && (
      <Box xcss={styles.clear}>
        <TextLink onClick={list.clearFilters}>Clear filters</TextLink>
      </Box>
    )}
  </Inline>
);
