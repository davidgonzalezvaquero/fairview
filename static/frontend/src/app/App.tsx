import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import { token } from '@atlaskit/tokens';
import type { MenuKey } from '@shared/types';
import { useEffect, useState, type ReactElement } from 'react';
import { RoleMenu } from '../components/RoleMenu';
import { useCurrentUser } from '../features/identity/hooks/useCurrentUser';
import type { AppDependencies } from './dependencies';
import { SectionContent } from './SectionContent';

const styles = cssMap({
  shell: {
    display: 'flex',
    minHeight: '100vh',
    // Narrow screens stack the menu above the content.
    '@media not all and (min-width: 48rem)': { flexDirection: 'column' },
  },
  sidebar: {
    width: '240px',
    flexShrink: 0,
    borderRightWidth: token('border.width'),
    borderRightStyle: 'solid',
    borderRightColor: token('color.border'),
    backgroundColor: token('elevation.surface'),
    '@media not all and (min-width: 48rem)': {
      width: '100%',
      borderRightStyle: 'none',
      borderBottomWidth: token('border.width'),
      borderBottomStyle: 'solid',
      borderBottomColor: token('color.border'),
    },
  },
  content: {
    flexGrow: 1,
    minWidth: 0,
    padding: token('space.400'),
    backgroundColor: token('elevation.surface.sunken'),
    '@media not all and (min-width: 48rem)': { padding: token('space.200') },
  },
});

export type AppProps = AppDependencies;

export const App = (props: AppProps): ReactElement => {
  const { user, error, isLoading } = useCurrentUser(props.api);
  const [selected, setSelected] = useState<MenuKey | undefined>(undefined);
  const [assignmentId, setAssignmentId] = useState<string | undefined>(undefined);

  const [visit, setVisit] = useState(0);

  // Choosing a menu item always lands on that section's first screen, also when it is the
  // current one: the new key remounts the section and drops its inner view.
  const selectSection = (key: MenuKey): void => {
    setVisit((previous) => previous + 1);
    setSelected(key);
    setAssignmentId(undefined);
  };

  useEffect(() => {
    const first = user?.menu[0];
    if (first && selected === undefined) {
      setSelected(first);
    }
  }, [user, selected]);

  return (
    <Box xcss={styles.shell}>
      {user && (
        <Box xcss={styles.sidebar}>
          <RoleMenu menu={user.menu} selected={selected} onSelect={selectSection} />
        </Box>
      )}
      <Box xcss={styles.content}>
        <Stack space="space.300">
          {isLoading && <Spinner label="Loading" />}
          {error && <SectionMessage appearance="error">{error}</SectionMessage>}
          {user && selected && (
            <SectionContent
              key={visit}
              {...props}
              section={selected}
              assignmentId={assignmentId}
              onOpenAssessment={setAssignmentId}
              onCloseAssessment={() => setAssignmentId(undefined)}
            />
          )}
        </Stack>
      </Box>
    </Box>
  );
};
