import { cssMap } from '@atlaskit/css';
import DynamicTable from '@atlaskit/dynamic-table';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonRatingRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { LabeledField } from '../../../components/LabeledField';
import { ScrollArea } from '../../../components/ScrollArea';
import { useRatingsTable, type RatingsSortKey } from '../hooks/useRatingsTable';
import { personRatingRow } from './personRatingRow';
import { SectionCard } from '../../../components/SectionCard';

const styles = cssMap({ search: { width: '240px' } });

const column = (
  key: RatingsSortKey,
  content: string,
): { key: RatingsSortKey; content: string; isSortable: boolean } => ({
  key,
  content,
  isSortable: true,
});

/** The column keys are the sort keys; the last column holds the row action. */
const HEAD = {
  cells: [
    column('name', 'User'),
    column('self', 'Self'),
    column('peers', 'Peers avg'),
    column('gap', 'Gap'),
    column('evidence', 'Evidence'),
    { key: 'actions', content: '' },
  ],
};

export interface RatingsByUserProps {
  readonly people: readonly PersonRatingRowView[];
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const RatingsByUser = (props: RatingsByUserProps): ReactElement => {
  const table = useRatingsTable(props.people);
  return (
    <SectionCard
      title="Ratings by user"
      collapseKey="review.ratings"
      aside={
        <Text size="small" color="color.text.subtle">
          Peers stay anonymous (Peer A, B, C). Peer scores show once 3 peers answer.
        </Text>
      }
    >
      <Stack space="space.150">
        <Box xcss={styles.search}>
          <LabeledField
            label="Search users"
            name="ratings-search"
            value={table.query}
            onChange={table.setQuery}
          />
        </Box>
        <ScrollArea>
          <DynamicTable
            label="Ratings by user"
            head={HEAD}
            rows={table.rows.map((person, position) =>
              personRatingRow({
                person,
                position,
                sortOrder: table.sortOrder,
                hasFocus: person.personKey === props.focusPersonKey,
                onViewAnswers: props.onViewAnswers,
              }),
            )}
            // The first render only reads the `default*` pair; later ones follow `sortKey`/`sortOrder`.
            defaultSortKey="gap"
            defaultSortOrder="DESC"
            sortKey={table.sortKey}
            sortOrder={table.sortOrder}
            onSort={({ key, sortOrder }) => table.sortBy(key, sortOrder)}
          />
        </ScrollArea>
      </Stack>
    </SectionCard>
  );
};
