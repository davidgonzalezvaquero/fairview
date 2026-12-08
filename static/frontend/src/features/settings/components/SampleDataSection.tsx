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
  const [team, setTeam] = useState<string>();
  const [confirming, setConfirming] = useState(false);
  const { status } = sample;
  const noTeams = status !== undefined && status.teams.length === 0;

  return (
    <Stack space="space.150">
      <Heading as="h2" size="medium">
        Sample data
      </Heading>
      <Text color="color.text.subtle">
        Load five example reviews built from a real team and its Jira work: four closed reviews,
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
            Teams with {status.minTeamSize} or more people. If you are not in the team, you are
            added to the sample reviews so you can try the review form.
          </Text>
          <SampleTeamPicker teams={status.teams} selectedId={team} onSelect={setTeam} />
        </Stack>
      )}
      {status && (
        <Inline space="space.100">
          <Button
            appearance="primary"
            isDisabled={!team || noTeams || sample.isAdding || sample.isRemoving}
            isLoading={sample.isAdding}
            onClick={() => team && sample.add(team)}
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
