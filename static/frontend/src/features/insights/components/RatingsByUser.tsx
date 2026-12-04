import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonRatingRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable } from '../../../components/DataTable';
import { ScrollArea } from '../../../components/ScrollArea';
import { useRatingsTable } from '../hooks/useRatingsTable';
import { PersonRatingRow } from './PersonRatingRow';
import { RatingsToolbar } from './RatingsToolbar';
import { SectionCard } from './SectionCard';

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
        <RatingsToolbar table={table} />
        <ScrollArea>
          <DataTable
            label="Ratings by user"
            headers={['User', 'Self', 'Peers avg', 'Gap', 'Evidence', '']}
          >
            {table.rows.map((person) => (
              <PersonRatingRow
                key={person.personKey}
                person={person}
                hasFocus={person.personKey === props.focusPersonKey}
                onViewAnswers={props.onViewAnswers}
              />
            ))}
          </DataTable>
        </ScrollArea>
      </Stack>
    </SectionCard>
  );
};
