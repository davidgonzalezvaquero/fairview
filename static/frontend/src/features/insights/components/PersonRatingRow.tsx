import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonRatingRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { TableRow } from '../../../components/DataTable';
import { formatPercent, formatSigned, formatValue } from '../utils/format';
import { RoleValue } from './RoleValue';

export interface PersonRatingRowProps {
  readonly person: PersonRatingRowView;
  readonly hasFocus: boolean;
  readonly onViewAnswers: (personKey: string) => void;
}

export const PersonRatingRow = (props: PersonRatingRowProps): ReactElement => {
  const { person } = props;
  return (
    <TableRow
      cells={[
        <Stack key="person">
          <Text weight="bold">{person.displayName}</Text>
          {person.teamName && (
            <Text size="small" color="color.text.subtle">
              {person.teamName}
            </Text>
          )}
        </Stack>,
        <RoleValue key="self" role="SELF" value={formatValue(person.selfAverage)} />,
        <RoleValue key="peers" role="PEER" value={formatValue(person.peersAverage)} />,
        <Text key="gap">{formatSigned(person.gap)}</Text>,
        <Text key="evidence">{formatPercent(person.evidencePercentage)}</Text>,
        <Button
          key="view"
          spacing="compact"
          autoFocus={props.hasFocus}
          aria-label={`View answers: ${person.displayName}`}
          onClick={() => props.onViewAnswers(person.personKey)}
        >
          View answers
        </Button>,
      ]}
    />
  );
};
