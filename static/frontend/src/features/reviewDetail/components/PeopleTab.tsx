import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewCompletionView, ReviewPersonView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { DataTable, TableRow } from '../../../components/DataTable';
import { PersonAvatar } from '../../../components/PersonAvatar';
import { PeerChip } from './PeerChip';
import { ReviewKpis } from './ReviewKpis';

export interface PeopleTabProps {
  readonly people: readonly ReviewPersonView[];
  readonly completion: ReviewCompletionView;
  readonly showKpis: boolean;
  readonly canRemovePeers: boolean;
  readonly onRemovePeer: (assignmentId: string) => void;
}

export const PeopleTab = ({
  people,
  completion,
  showKpis,
  canRemovePeers,
  onRemovePeer,
}: PeopleTabProps): ReactElement => (
  <Stack space="space.200">
    {showKpis && <ReviewKpis completion={completion} />}
    <Card>
      <DataTable label="People" headers={['Person', 'Manager', 'Peers · from Teamwork Graph']}>
        {people.map((person) => (
          <TableRow
            key={person.displayName}
            cells={[
              <Inline key="name" space="space.100" alignBlock="center">
                <PersonAvatar name={person.displayName} />
                <Text weight="bold">{person.displayName}</Text>
              </Inline>,
              <Text key="manager">{person.managerName ?? '—'}</Text>,
              <Inline key="peers" space="space.100">
                {person.peers.map((peer) => (
                  <PeerChip
                    key={peer.assignmentId}
                    peer={peer}
                    isRemovable={canRemovePeers}
                    onRemove={onRemovePeer}
                  />
                ))}
              </Inline>,
            ]}
          />
        ))}
      </DataTable>
      <Text size="small" color="color.text.subtle">
        Showing {people.length} of {people.length} people
      </Text>
    </Card>
  </Stack>
);
