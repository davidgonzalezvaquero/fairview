import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import type { SampleDataStatusResponse } from '@shared/types';
import type { ReactElement, ReactNode } from 'react';
import { Card } from '../../../components/Card';
import { SampleTeamPicker } from './SampleTeamPicker';

export interface AddSampleDataCardProps {
  /** Undefined until the status has loaded: the team choice and the button wait for it. */
  readonly status: SampleDataStatusResponse | undefined;
  readonly isHrAdmin: boolean;
  readonly selectedTeamIds: readonly string[];
  readonly onToggleTeam: (teamId: string) => void;
  readonly isAdding: boolean;
  readonly isRemoving: boolean;
  /** Result of the last add, when it was the last action. */
  readonly message: ReactNode;
  readonly onAdd: () => void;
}

/** The first box of the Sample data tab: choose teams and load example reviews. */
export const AddSampleDataCard = ({
  status,
  isHrAdmin,
  selectedTeamIds,
  onToggleTeam,
  isAdding,
  isRemoving,
  message,
  onAdd,
}: AddSampleDataCardProps): ReactElement => {
  const noTeams = status !== undefined && status.teams.length === 0;
  return (
    <Card>
      <Stack space="space.150">
        <Heading as="h2" size="small">
          Sample data
        </Heading>
        <Text color="color.text.subtle">
          Load example reviews built from up to five real teams and their Jira work: closed reviews
          for this year and last year (quarterly ones and one annual review) and one open review you
          can answer. Ratings and comments are made up and marked as Sample. Sample reviews also
          count in Insights across reviews, together with real ones, until you remove them. Nothing
          is sent to anyone.
        </Text>
        {message}
        {noTeams && (
          <SectionMessage appearance="warning">
            Sample data needs a team with at least {status.minTeamSize} people. Create one in Teams
            and come back.
          </SectionMessage>
        )}
        {!isHrAdmin && (
          <SectionMessage appearance="information">
            Only HR admins see sample reviews in Performance reviews and Insights. You can still
            answer yours in Pending reviews.
          </SectionMessage>
        )}
        {status && !noTeams && (
          <Stack space="space.050">
            <Text color="color.text.subtle">
              Choose up to {status.maxTeams} teams with {status.minTeamSize} or more people each.
              Sample data uses at most {status.maxPeople} people in total. If you are not in a team
              you choose, you are added to the sample reviews so you can try the review form.
            </Text>
            <Text size="small" weight="bold">
              {selectedTeamIds.length} of {status.maxTeams} teams selected
            </Text>
            <SampleTeamPicker
              teams={status.teams}
              selectedIds={selectedTeamIds}
              maxTeams={status.maxTeams}
              onToggle={onToggleTeam}
            />
          </Stack>
        )}
        {status && (
          <Inline>
            <Button
              appearance="primary"
              isDisabled={selectedTeamIds.length === 0 || noTeams || isAdding || isRemoving}
              isLoading={isAdding}
              onClick={onAdd}
            >
              Add sample data
            </Button>
          </Inline>
        )}
      </Stack>
    </Card>
  );
};
