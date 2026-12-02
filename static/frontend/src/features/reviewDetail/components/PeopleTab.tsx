import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewCompletionView, ReviewPersonView } from '@shared/types';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { DataTable, TableRow } from '../../../components/DataTable';
import { PersonAvatar } from '../../../components/PersonAvatar';
import { ScrollArea } from '../../../components/ScrollArea';
import {
  RECALCULATED_NOTICE,
  type ManagerAssignment,
} from '../hooks/useManagerAssignment';
import { ManagerSelect } from './ManagerSelect';
import { PeerChip } from './PeerChip';
import { ReviewKpis } from './ReviewKpis';

export interface PeopleTabProps {
  readonly people: readonly ReviewPersonView[];
  readonly completion: ReviewCompletionView;
  /** Draft shows KPIs and removable peer chips; Open/Closed shows peer review progress. */
  readonly isDraft: boolean;
  readonly onRemovePeer: (assignmentId: string) => void;
  readonly manager: ManagerAssignment;
}

export const PeopleTab = ({
  people,
  completion,
  isDraft,
  onRemovePeer,
  manager,
}: PeopleTabProps): ReactElement => (
  <Stack space="space.200">
    {manager.error && <SectionMessage appearance="error">{manager.error}</SectionMessage>}
    {manager.recalculated && (
      <SectionMessage appearance="information">{RECALCULATED_NOTICE}</SectionMessage>
    )}
    {isDraft && <ReviewKpis completion={completion} />}
    <Card>
      <ScrollArea>
        <DataTable
          label="People"
          headers={
            isDraft
              ? ['Person', 'Manager', 'Peers · from Teamwork Graph']
              : ['Person', 'Manager', 'Self-review', 'Peer reviews']
          }
        >
          {people.map((person) => (
            <TableRow
              key={person.personKey ?? person.displayName}
              cells={[
                <Inline key="name" space="space.100" alignBlock="center">
                  <PersonAvatar name={person.displayName} />
                  <Text weight="bold">{person.displayName}</Text>
                </Inline>,
                isDraft && person.personKey ? (
                  <ManagerSelect
                    key="manager"
                    inputId={`manager-${person.personKey}`}
                    managerName={
                      manager.isSaving(person.personKey)
                        ? (manager.pendingName(person.personKey) ?? undefined)
                        : person.managerName
                    }
                    isDisabled={manager.isSaving(person.personKey)}
                    defaultOptions={manager.defaultOptions}
                    searchUsers={manager.searchUsers}
                    onChange={(option) => {
                      if (person.personKey) manager.setManager(person.personKey, option);
                    }}
                  />
                ) : (
                  <Text key="manager">{person.managerName ?? '—'}</Text>
                ),
                ...(isDraft
                  ? []
                  : [
                      <Text key="self-review">{person.selfReviewSubmitted ? 'Submitted' : '—'}</Text>,
                    ]),
                isDraft ? (
                  <Inline key="peers" space="space.100">
                    {person.peers.map((peer) => (
                      <PeerChip
                        key={peer.assignmentId}
                        peer={peer}
                        isRemovable
                        onRemove={onRemovePeer}
                      />
                    ))}
                  </Inline>
                ) : (
                  <Text key="peer-reviews">
                    {person.peerReviews
                      ? `${person.peerReviews.submitted} of ${person.peerReviews.expected}`
                      : '—'}
                  </Text>
                ),
              ]}
            />
          ))}
        </DataTable>
      </ScrollArea>
      <Text size="small" color="color.text.subtle">
        Showing {people.length} of {people.length} {people.length === 1 ? 'person' : 'people'}
      </Text>
    </Card>
  </Stack>
);
