import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import Tag from '@atlaskit/tag/removable-tag';
import type { ReviewCompletionView, ReviewPersonView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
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
  <>
    {showKpis && <ReviewKpis completion={completion} />}
    <DataTable label="People" headers={['Person', 'Manager', 'Peers from Teamwork Graph']}>
      {people.map((person) => (
        <TableRow
          key={person.displayName}
          cells={[
            <Text key="name" weight="bold">
              {person.displayName}
            </Text>,
            <Text key="manager">{person.managerName ?? '—'}</Text>,
            <Inline key="peers" space="space.100">
              {person.peers.map((peer) => (
                <Tag
                  key={peer.assignmentId}
                  text={peer.displayName}
                  color="teal"
                  isRemovable={canRemovePeers}
                  removeButtonLabel={`Remove ${peer.displayName}`}
                  onAfterRemoveAction={() => onRemovePeer(peer.assignmentId)}
                />
              ))}
            </Inline>,
          ]}
        />
      ))}
    </DataTable>
  </>
);
