import Avatar from '@atlaskit/avatar';
import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonRatingRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { TableRow } from '../../../components/DataTable';
import { formatSigned, formatValue } from '../utils/format';
import { EvidenceBar } from './EvidenceBar';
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
      ]}
    />
  );
};
