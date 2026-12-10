import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewPeopleSummaryView, ReviewPersonView } from '@shared/types';
import SectionMessage from '@atlaskit/section-message/message';
import Lozenge from '@atlaskit/lozenge';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { KpiStrip } from '../../../components/KpiStrip';
import { KpiTile } from '../../../components/KpiTile';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ScrollArea } from '../../../components/ScrollArea';
import { RECALCULATED_NOTICE, type ManagerAssignment } from '../hooks/useManagerAssignment';
import { FewPeersIcon, FewPeersNotice } from './FewPeersNotice';
import { ManagerSelect } from './ManagerSelect';
import { PeerChip } from './PeerChip';
import { PeerReviewProgress } from './PeerReviewProgress';
import { SelfReviewLozenge } from './SelfReviewLozenge';
import { UserCell } from './UserCell';

export interface PeopleTabProps {
  readonly people: readonly ReviewPersonView[];
  readonly summary: ReviewPeopleSummaryView;
  /** Draft shows removable peer chips; Open/Closed shows self and peer review progress. */
  readonly isDraft: boolean;
  readonly onRemovePeer: (assignmentId: string) => void;
  readonly manager: ManagerAssignment;
}

const plural = (count: number, one: string, many: string): string =>
  `${count} ${count === 1 ? one : many}`;

const summaryLine = ({ users, peerReviews }: ReviewPeopleSummaryView): string =>
  `${plural(users, 'user', 'users')} · ${plural(peerReviews, 'peer review', 'peer reviews')}`;

/** Definition, Draft: «People: 4 KPIs at zero». Counts come from the backend summary. */
const DraftKpis = ({ summary }: { readonly summary: ReviewPeopleSummaryView }): ReactElement => (
  <KpiStrip>
    <KpiTile label="Reviews completed" value="0%" muted />
    <KpiTile label="Self-reviews" value={`0 / ${summary.users}`} muted />
    <KpiTile label="Peer reviews" value={`0 / ${summary.peerReviews}`} muted />
    <KpiTile label="Ratings with evidence" value="0%" muted />
  </KpiStrip>
);

const PeerCell = ({
  person,
  isDraft,
  onRemovePeer,
}: {
  readonly person: ReviewPersonView;
  readonly isDraft: boolean;
  readonly onRemovePeer: (assignmentId: string) => void;
}): ReactElement => (
  <Stack space="space.050">
    {isDraft ? (
      <Inline space="space.100" shouldWrap>
        {person.peers.map((peer) => (
          <PeerChip key={peer.assignmentId} peer={peer} isRemovable onRemove={onRemovePeer} />
        ))}
        {person.hasFewPeers && <FewPeersIcon peerCount={person.peerCount} />}
      </Inline>
    ) : person.peerReviews ? (
      <PeerReviewProgress
        submitted={person.peerReviews.submitted}
        expected={person.peerReviews.expected}
      />
    ) : (
      <Text>—</Text>
    )}
    {person.hasFewPeers && !isDraft && <FewPeersNotice peerCount={person.peerCount} />}
  </Stack>
);

export const PeopleTab = ({
  people,
  summary,
  isDraft,
  onRemovePeer,
  manager,
}: PeopleTabProps): ReactElement => (
  <Stack space="space.200">
    {manager.error && <SectionMessage appearance="error">{manager.error}</SectionMessage>}
    {manager.recalculated && (
      <SectionMessage appearance="information">{RECALCULATED_NOTICE}</SectionMessage>
    )}
    {isDraft && <DraftKpis summary={summary} />}
    <Text color="color.text.subtle">{summaryLine(summary)}</Text>
    <Card>
      <ScrollArea>
        <DataTable
          label="Users"
          headers={
            isDraft
              ? ['User', 'Manager', 'Peers · from Teamwork Graph']
              : ['User', 'Manager', 'Self-review', 'Peer reviews']
          }
        >
          {people.map((person) => (
            <TableRow
              key={person.personKey ?? person.displayName}
              cells={[
                <Inline key="name" space="space.100" alignBlock="center">
                  <UserCell displayName={person.displayName} avatarUrl={person.avatarUrl} />
                  {person.isComplete && <Lozenge appearance="success">Complete</Lozenge>}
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
                      <SelfReviewLozenge
                        key="self-review"
                        status={person.selfReviewStatus ?? 'NOT_STARTED'}
                      />,
                    ]),
                <PeerCell
                  key="peers"
                  person={person}
                  isDraft={isDraft}
                  onRemovePeer={onRemovePeer}
                />,
              ]}
            />
          ))}
        </DataTable>
      </ScrollArea>
      <Text size="small" color="color.text.subtle">
        Showing {people.length} of {people.length} {people.length === 1 ? 'user' : 'users'}
      </Text>
    </Card>
  </Stack>
);
