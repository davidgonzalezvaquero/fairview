import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import { Card } from '../components/Card';
import { HrGroupForm } from '../features/settings/components/HrGroupForm';
import { useSettings } from '../features/settings/hooks/useSettings';
import type { SettingsApi } from '../ports/SettingsApi';

export interface SettingsPageProps {
  readonly api: SettingsApi;
}

export const SettingsPage = ({ api }: SettingsPageProps): ReactElement => {
  const settings = useSettings(api);

  return (
    <Stack space="space.300">
      <Heading as="h1" size="large">
        Settings
      </Heading>
      {settings.isLoading && <Spinner label="Loading" />}
      {settings.error && <SectionMessage appearance="error">{settings.error}</SectionMessage>}
      {settings.isSaved && <SectionMessage appearance="success">Settings saved</SectionMessage>}
      {!settings.isLoading && (
        <Card>
          <HrGroupForm
            // A new saved group resets the selection to what is stored.
            key={settings.hrGroup ?? 'none'}
            api={api}
            savedGroup={settings.hrGroup}
            isSaving={settings.isSaving}
            onSave={settings.save}
          />
        </Card>
      )}
    </Stack>
  );
};
