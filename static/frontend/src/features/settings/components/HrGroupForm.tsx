import Button from '@atlaskit/button/default/button';
import { Label } from '@atlaskit/form';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import AsyncSelect from '@atlaskit/select/async-select';
import { useState, type ReactElement } from 'react';
import type { SettingsApi } from '../../../ports/SettingsApi';

interface GroupOption {
  readonly label: string;
  readonly value: string;
}

export interface HrGroupFormProps {
  readonly api: SettingsApi;
  /** The group saved so far; empty until a Jira administrator chooses one. */
  readonly savedGroup?: string;
  readonly isSaving: boolean;
  readonly onSave: (group: string) => void;
}

const toOption = (group: string): GroupOption => ({ label: group, value: group });

export const HrGroupForm = ({
  api,
  savedGroup,
  isSaving,
  onSave,
}: HrGroupFormProps): ReactElement => {
  const [chosen, setChosen] = useState<GroupOption | undefined>(
    savedGroup ? toOption(savedGroup) : undefined,
  );

  const loadOptions = async (query: string): Promise<GroupOption[]> => {
    const result = await api.searchGroups({ query });
    return result.ok ? result.value.groups.map(toOption) : [];
  };

  return (
    <Stack space="space.100">
      <Label htmlFor="hr-group">HR admin group</Label>
      <AsyncSelect<GroupOption>
        inputId="hr-group"
        cacheOptions
        defaultOptions
        loadOptions={loadOptions}
        value={chosen}
        onChange={(option) => setChosen(option ?? undefined)}
      />
      <Text size="small" color="color.text.subtle">
        Members of this group can create, launch and share reviews and see all insights.
      </Text>
      <div>
        <Button
          appearance="primary"
          isDisabled={!chosen || chosen.value === savedGroup}
          isLoading={isSaving}
          onClick={() => chosen && onSave(chosen.value)}
        >
          Save
        </Button>
      </div>
    </Stack>
  );
};
