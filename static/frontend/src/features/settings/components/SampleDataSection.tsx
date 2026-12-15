import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import { useState, type ReactElement } from 'react';
import type { SampleDataApi } from '../../../ports/SampleDataApi';
import { useSampleData } from '../hooks/useSampleData';
import { AddSampleDataCard } from './AddSampleDataCard';
import { RemoveSampleDataCard } from './RemoveSampleDataCard';
import { RemoveSampleDataModal } from './RemoveSampleDataModal';

export interface SampleDataSectionProps {
  readonly api: SampleDataApi;
  /** Whether the person loading the data is an HR admin (derived from their menu). */
  readonly isHrAdmin: boolean;
}

type Action = 'add' | 'remove';

/** Two boxes: loading sample data first, removing it below. */
export const SampleDataSection = ({ api, isHrAdmin }: SampleDataSectionProps): ReactElement => {
  const sample = useSampleData(api);
  const [teamIds, setTeamIds] = useState<readonly string[]>([]);
  const [confirming, setConfirming] = useState(false);
  // The result message shows in the box of the action that produced it.
  const [lastAction, setLastAction] = useState<Action>();
  const { status } = sample;
  const toggleTeam = (id: string): void =>
    setTeamIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  const messageFor = (action: Action): ReactElement | null =>
    sample.message && lastAction === action ? (
      <SectionMessage appearance={sample.message.kind === 'success' ? 'success' : 'error'}>
        {sample.message.text}
      </SectionMessage>
    ) : null;

  return (
    <Stack space="space.200">
      {sample.isLoading && <Spinner label="Loading sample data" />}
      {sample.loadError && <SectionMessage appearance="error">{sample.loadError}</SectionMessage>}
      <AddSampleDataCard
        status={status}
        isHrAdmin={isHrAdmin}
        selectedTeamIds={teamIds}
        onToggleTeam={toggleTeam}
        isAdding={sample.isAdding}
        isRemoving={sample.isRemoving}
        message={messageFor('add')}
        onAdd={() => {
          setLastAction('add');
          sample.add(teamIds);
        }}
      />
      {status && (
        <RemoveSampleDataCard
          hasSampleReviews={status.sampleReviewCount > 0}
          isAdding={sample.isAdding}
          isRemoving={sample.isRemoving}
          message={messageFor('remove')}
          onRemove={() => setConfirming(true)}
        />
      )}
      <RemoveSampleDataModal
        isOpen={confirming}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          setLastAction('remove');
          sample.remove();
        }}
      />
    </Stack>
  );
};
