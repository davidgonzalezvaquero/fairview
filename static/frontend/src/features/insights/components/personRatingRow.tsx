import Avatar from '@atlaskit/avatar';
import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { RowType } from '@atlaskit/dynamic-table/types';
import type { PersonRatingRowView } from '@shared/types';
import type { SortOrder } from '../hooks/useRatingsTable';
import { formatSigned, formatValue } from '../utils/format';
import { EvidenceBar } from './EvidenceBar';
import { RoleValue } from './RoleValue';

export interface PersonRatingRowArgs {
  readonly person: PersonRatingRowView;
  /** Place of the row in the order chosen by the table hook. */
  readonly position: number;
  readonly sortOrder: SortOrder;
  readonly hasFocus: boolean;
  readonly onViewAnswers: (personKey: string) => void;
}

export const personRatingRow = (props: PersonRatingRowArgs): RowType => {
  const { person } = props;
  // `DynamicTable` sorts by cell key. The hook already ordered the rows (empty values last), so
  // every cell carries the position, signed so that either direction keeps that order.
  const sortValue = props.sortOrder === 'ASC' ? props.position : -props.position;
  const contents = [
        // The DTO carries no photo: the ADS default avatar shows. The name is next to it.
        <Inline key="person" space="space.100" alignBlock="center">
          <Avatar size="medium" />
          <Stack>
            <Text weight="bold">{person.displayName}</Text>
            {person.teamName && (
              <Text size="small" color="color.text.subtle">
                {person.teamName}
              </Text>
            )}
          </Stack>
        </Inline>,
        <RoleValue key="self" role="SELF" value={formatValue(person.selfAverage)} />,
        <RoleValue key="peers" role="PEER" value={formatValue(person.peersAverage)} />,
        <Text key="gap">{formatSigned(person.gap)}</Text>,
        <EvidenceBar
          key="evidence"
          percentage={person.evidencePercentage}
          name={person.displayName}
        />,
        <Button
          key="view"
          spacing="compact"
          autoFocus={props.hasFocus}
          aria-label={`View answers: ${person.displayName}`}
          onClick={() => props.onViewAnswers(person.personKey)}
        >
          View answers
        </Button>,
  ];
  return {
    key: person.personKey,
    cells: contents.map((content) => ({ key: sortValue, content })),
  };
};
