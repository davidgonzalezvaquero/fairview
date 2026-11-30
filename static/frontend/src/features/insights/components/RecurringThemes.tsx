import { cssMap } from '@atlaskit/css';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReviewThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import type { RemoteResult } from '../hooks/useRemoteResult';
import { SectionCard } from './SectionCard';
import { ThemeRow } from './ThemeRow';

const styles = cssMap({
  column: { display: 'flex', flexDirection: 'column', flexGrow: 3, flexBasis: '360px', minWidth: '0px' },
});

export interface RecurringThemesProps {
  readonly themes: RemoteResult<ReviewThemesView>;
}

/** Spinner while loading; the block disappears on failure, hidden data or no themes. */
export const RecurringThemes = ({ themes }: RecurringThemesProps): ReactElement | null => {
  const list = themes.data?.hidden ? [] : (themes.data?.themes ?? []);
  if (!themes.isLoading && (themes.error || list.length === 0)) return null;

  return (
    <Box xcss={styles.column}>
      <SectionCard
        title="Recurring themes in comments"
        aside={<Lozenge appearance="new">by Rovo</Lozenge>}
      >
        {themes.isLoading ? (
          <Spinner label="Loading themes" />
        ) : (
          <Stack space="space.100">
            {list.map((theme) => (
              <ThemeRow key={theme.title} theme={theme} />
            ))}
          </Stack>
        )}
      </SectionCard>
    </Box>
  );
};
