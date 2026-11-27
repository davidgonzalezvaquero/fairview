import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { MenuKey } from '@shared/types';
import { useEffect, useState, type ReactElement } from 'react';
import { RoleMenu } from '../components/RoleMenu';
import { SectionPlaceholder } from '../components/SectionPlaceholder';
import { useCurrentUser } from '../features/identity/hooks/useCurrentUser';
import type { FairviewApi } from '../ports/FairviewApi';
import { ReviewsPage } from '../pages/ReviewsPage';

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
    <Box padding="space.400" backgroundColor="elevation.surface.sunken">
      <Stack space="space.300">
        <Heading as="h1" size="xxlarge">
          Fairview
        </Heading>
        <Text>Fair reviews, seen from every angle.</Text>
        {isLoading && <Spinner label="Loading" />}
        {error && <SectionMessage appearance="error">{error}</SectionMessage>}
        {user && (
          <Inline space="space.400">
            <RoleMenu menu={user.menu} selected={selected} onSelect={setSelected} />
            <Box>
              {selected === 'reviews' ? (
                <ReviewsPage api={api} />
              ) : (
                selected && <SectionPlaceholder section={selected} />
              )}
            </Box>
          </Inline>
        )}
      </Stack>
    </Box>
  );
};
