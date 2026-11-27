import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import { token } from '@atlaskit/tokens';
import type { MenuKey } from '@shared/types';
import { useEffect, useState, type ReactElement } from 'react';
import { RoleMenu } from '../components/RoleMenu';
import { SectionPlaceholder } from '../components/SectionPlaceholder';
import { useCurrentUser } from '../features/identity/hooks/useCurrentUser';
import type { FairviewApi } from '../ports/FairviewApi';
import { ReviewsPage } from '../pages/ReviewsPage';

const styles = cssMap({
  shell: {
    display: 'flex',
    minHeight: '100vh',
  },
  sidebar: {
    width: '240px',
    flexShrink: 0,
    borderRightWidth: token('border.width'),
    borderRightStyle: 'solid',
    borderRightColor: token('color.border'),
    backgroundColor: token('elevation.surface'),
  },
  content: {
    flexGrow: 1,
    minWidth: 0,
    padding: token('space.400'),
    backgroundColor: token('elevation.surface.sunken'),
  },
});

export interface AppProps {
  readonly api: FairviewApi;
}

export const App = ({ api }: AppProps): ReactElement => {
  const { user, error, isLoading } = useCurrentUser(api);
  const [selected, setSelected] = useState<MenuKey | undefined>(undefined);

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
          <RoleMenu menu={user.menu} selected={selected} onSelect={setSelected} />
        </Box>
      )}
      <Box xcss={styles.content}>
        <Stack space="space.300">
          {isLoading && <Spinner label="Loading" />}
          {error && <SectionMessage appearance="error">{error}</SectionMessage>}
          {user &&
            (selected === 'reviews' ? (
              <ReviewsPage api={api} />
            ) : (
              selected && <SectionPlaceholder section={selected} />
            ))}
        </Stack>
      </Box>
    </Box>
  );
};
