import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import Tab from '@atlaskit/tabs/tab';
import TabList from '@atlaskit/tabs/tab-list';
import TabPanel from '@atlaskit/tabs/tab-panel';
import Tabs from '@atlaskit/tabs/tabs';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { Card } from '../components/Card';
import { HrGroupForm } from '../features/settings/components/HrGroupForm';
import { SampleDataSection } from '../features/settings/components/SampleDataSection';
import { useSettings } from '../features/settings/hooks/useSettings';
import type { SampleDataApi } from '../ports/SampleDataApi';
import type { SettingsApi } from '../ports/SettingsApi';

// Tab panels are flex containers: without a full width the HR card shrinks to its content.
const styles = cssMap({
  panel: { width: '100%', paddingBlockStart: token('space.200') },
});

export interface SettingsPageProps {
  readonly api: SettingsApi;
  readonly sampleDataApi: SampleDataApi;
  readonly isHrAdmin: boolean;
}

export const SettingsPage = ({ api, sampleDataApi, isHrAdmin }: SettingsPageProps): ReactElement => {
  const settings = useSettings(api);
  const { saved } = settings;

  return (
    <Stack space="space.300">
      <Heading as="h1" size="large">
        Settings
      </Heading>
      <Tabs id="settings">
        <TabList>
          <Tab>HR admins</Tab>
          <Tab>Sample data</Tab>
        </TabList>
        <TabPanel>
          <Box xcss={styles.panel}>
            <Stack space="space.200">
              {settings.isLoading && <Spinner label="Loading" />}
              {settings.error && (
                <SectionMessage appearance="error">{settings.error}</SectionMessage>
              )}
              {settings.isSaved && (
                <SectionMessage appearance="success">Settings saved</SectionMessage>
              )}
              {!settings.isLoading && saved && (
                <Card>
                  <HrGroupForm
                    // A newly saved selection resets the form to what is stored.
                    key={`${saved.includeJiraAdmins}|${saved.hrGroups.join('|')}`}
                    api={api}
                    saved={saved}
                    isSaving={settings.isSaving}
                    onSave={settings.save}
                  />
                </Card>
              )}
            </Stack>
          </Box>
        </TabPanel>
        <TabPanel>
          <Box xcss={styles.panel}>
            <Card>
              <SampleDataSection api={sampleDataApi} isHrAdmin={isHrAdmin} />
            </Card>
          </Box>
        </TabPanel>
      </Tabs>
    </Stack>
  );
};
