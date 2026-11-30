import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonRatingRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable } from '../../../components/DataTable';
import { PersonRatingRow } from './PersonRatingRow';
import { ScrollArea } from '../../../components/ScrollArea';
import { SectionCard } from './SectionCard';

export interface RatingsByPersonProps {
  readonly people: readonly PersonRatingRowView[];
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const RatingsByPerson = (props: RatingsByPersonProps): ReactElement => (
  <SectionCard
    title="Ratings by person"
    aside={
      <Text size="small" color="color.text.subtle">
        Peers stay anonymous (Peer A, B, C). Peer scores show once 3 peers answer.
      </Text>
    }
  >
    <ScrollArea>
      <DataTable
        label="Ratings by person"
        headers={['Person', 'Self', 'Peers avg', 'Gap', 'Evidence', '']}
      >
        {props.people.map((person) => (
          <PersonRatingRow
            key={person.personKey}
            person={person}
            hasFocus={person.personKey === props.focusPersonKey}
            onViewAnswers={props.onViewAnswers}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </SectionCard>
);
