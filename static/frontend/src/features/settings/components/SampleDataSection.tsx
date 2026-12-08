import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import { useState, type ReactElement } from 'react';
import type { SampleDataApi } from '../../../ports/SampleDataApi';
import { useSampleData } from '../hooks/useSampleData';
import { RemoveSampleDataModal } from './RemoveSampleDataModal';
import { SampleTeamPicker } from './SampleTeamPicker';

export interface SampleDataSectionProps {
  readonly api: SampleDataApi;
  /** Whether the person loading the data is an HR admin (derived from their menu). */
  readonly isHrAdmin: boolean;
}

export const SampleDataSection = ({ api, isHrAdmin }: SampleDataSectionProps): ReactElement => {
  const sample = useSampleData(api);
  const [teamIds, setTeamIds] = useState<readonly string[]>([]);
  const [confirming, setConfirming] = useState(false);
  const { status } = sample;
  const toggleTeam = (id: string): void =>
    setTeamIds((current) =>
      current.includes(id) ? current.filter((x) => x !== id) : [...current, id],
    );
  const noTeams = status !== undefined && status.teams.length === 0;

  return (
    <Stack space="space.150">
      <Heading as="h2" size="medium">
        Sample data
      </Heading>
      <Text color="color.text.subtle">
        Load five example reviews built from up to three real teams and their Jira work: four closed reviews,
        one for each of the last four quarters, and one open review you can answer. Ratings and
        comments are made up and marked as Sample. Sample reviews also count in Insights across
        reviews, together with real ones, until you remove them. Nothing is sent to anyone.
      </Text>
      {sample.isLoading && <Spinner label="Loading sample data" />}
      {sample.loadError && <SectionMessage appearance="error">{sample.loadError}</SectionMessage>}
      {sample.message && (
        <SectionMessage appearance={sample.message.kind === 'success' ? 'success' : 'error'}>
          {sample.message.text}
        </SectionMessage>
      )}
      {noTeams && (
        <SectionMessage appearance="warning">
          Sample data needs a team with at least {status.minTeamSize} people. Create one in Teams
          and come back.
        </SectionMessage>
      )}
      {!isHrAdmin && (
        <SectionMessage appearance="information">
          Only HR admins see sample reviews in Reviews and Insights. You can still answer yours in
          My reviews.
        </SectionMessage>
      )}
      {status && !noTeams && (
        <Stack space="space.050">
          <Text size="small" color="color.text.subtle">
            Choose up to {status.maxTeams} teams with {status.minTeamSize} or more people each.
            Sample data uses at most {status.maxPeople} people in total. If you are not in a team
            you choose, you are added to the sample reviews so you can try the review form.
          </Text>
          <Text size="small" weight="bold">
            {teamIds.length} of {status.maxTeams} teams selected
          </Text>
          <SampleTeamPicker
            teams={status.teams}
            selectedIds={teamIds}
            maxTeams={status.maxTeams}
            onToggle={toggleTeam}
          />
        </Stack>
      )}
      {status && (
        <Inline space="space.100">
          <Button
            appearance="primary"
            isDisabled={teamIds.length === 0 || noTeams || sample.isAdding || sample.isRemoving}
            isLoading={sample.isAdding}
            onClick={() => sample.add(teamIds)}
          >
            Add sample data
          </Button>
          <Button
            isDisabled={status.sampleReviewCount === 0 || sample.isAdding}
            isLoading={sample.isRemoving}
            onClick={() => setConfirming(true)}
          >
            Remove sample data
          </Button>
        </Inline>
      )}
      <RemoveSampleDataModal
        isOpen={confirming}
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          sample.remove();
        }}
      />
    </Stack>
  );
};
