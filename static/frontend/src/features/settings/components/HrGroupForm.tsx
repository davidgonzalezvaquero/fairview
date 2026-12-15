import Button from '@atlaskit/button/default/button';
import { Label } from '@atlaskit/form';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import AsyncSelect from '@atlaskit/select/async-select';
import { useState, type ReactElement } from 'react';
import type { HrAccessSettings } from '@shared/types';
import type { SettingsApi } from '../../../ports/SettingsApi';

interface GroupOption {
  readonly label: string;
  readonly value: string;
  readonly isJiraAdmins?: boolean;
}

const JIRA_ADMINS: GroupOption = {
  label: 'Jira administrators',
  value: '__jira-administrators__',
  isJiraAdmins: true,
};

export interface HrGroupFormProps {
  readonly api: SettingsApi;
  /** What is stored so far; the fixed option is on by default. */
  readonly saved: HrAccessSettings;
  readonly isSaving: boolean;
  readonly onSave: (settings: HrAccessSettings) => void;
}

const toOption = (group: string): GroupOption => ({ label: group, value: group });

const toOptions = (settings: HrAccessSettings): GroupOption[] => [
  ...(settings.includeJiraAdmins ? [JIRA_ADMINS] : []),
  ...settings.hrGroups.map(toOption),
];

const toSettings = (options: readonly GroupOption[]): HrAccessSettings => ({
  includeJiraAdmins: options.some((option) => option.isJiraAdmins),
  hrGroups: options.filter((option) => !option.isJiraAdmins).map((option) => option.value),
});

const sameSelection = (a: HrAccessSettings, b: HrAccessSettings): boolean =>
  a.includeJiraAdmins === b.includeJiraAdmins &&
  a.hrGroups.length === b.hrGroups.length &&
  a.hrGroups.every((group) => b.hrGroups.includes(group));

export const HrGroupForm = ({ api, saved, isSaving, onSave }: HrGroupFormProps): ReactElement => {
  const [chosen, setChosen] = useState<readonly GroupOption[]>(() => toOptions(saved));
  const next = toSettings(chosen);

  const loadOptions = async (query: string): Promise<GroupOption[]> => {
    const result = await api.searchGroups({ query });
    const groups = result.ok ? result.value.groups.map(toOption) : [];
    const matchesFixed = JIRA_ADMINS.label.toLowerCase().includes(query.trim().toLowerCase());
    return matchesFixed ? [JIRA_ADMINS, ...groups] : groups;
  };

  return (
    <Stack space="space.100">
      <Label htmlFor="hr-group">HR admin groups</Label>
      <AsyncSelect<GroupOption, true>
        inputId="hr-group"
        isMulti
        cacheOptions
        defaultOptions
        loadOptions={loadOptions}
        value={chosen}
        onChange={(options) => setChosen(options)}
      />
      <Text size="small" color="color.text.subtle">
        Members of these groups can create, launch and share reviews and see all insights.
      </Text>
      <div>
        <Button
          appearance="primary"
          isDisabled={chosen.length === 0 || sameSelection(next, saved)}
          isLoading={isSaving}
          onClick={() => onSave(next)}
        >
          Save
        </Button>
      </div>
    </Stack>
  );
};
