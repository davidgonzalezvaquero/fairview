import Checkbox from '@atlaskit/checkbox/checkbox';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { TeamView } from '@shared/types';
import type { ReactElement } from 'react';

export interface PeopleStepProps {
  readonly teams: readonly TeamView[];
  readonly selected: readonly string[];
  readonly onToggle: (teamId: string) => void;
}

export const PeopleStep = ({ teams, selected, onToggle }: PeopleStepProps): ReactElement => (
  <Stack space="space.200">
    <Text weight="bold">Teams to review</Text>
    {teams.length === 0 && <Text>No teams available</Text>}
    {teams.map((team) => (
      <Checkbox
        key={team.id}
        name="teams"
        value={team.id}
        label={`${team.name} (${team.memberCount})`}
        isChecked={selected.includes(team.id)}
        onChange={() => onToggle(team.id)}
      />
    ))}
  </Stack>
);
