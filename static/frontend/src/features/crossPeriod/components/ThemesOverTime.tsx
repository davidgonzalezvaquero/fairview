import { cssMap } from '@atlaskit/css';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import Spinner from '@atlaskit/spinner/spinner';
import type { CrossPeriodThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import { SectionCard } from '../../insights/components/SectionCard';
import type { RemoteResult } from '../../insights/hooks/useRemoteResult';
import { TrendThemeRow } from './TrendThemeRow';

const styles = cssMap({
  column: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 2,
    flexBasis: '320px',
    minWidth: '0px',
  },
});

export interface ThemesOverTimeProps {
  readonly themes: RemoteResult<CrossPeriodThemesView>;
}

/** Spinner while loading; the block disappears on failure, hidden data or no themes. */
export const ThemesOverTime = ({ themes }: ThemesOverTimeProps): ReactElement | null => {
  const list = themes.data?.hidden ? [] : (themes.data?.themes ?? []);
  if (!themes.isLoading && (themes.error || list.length === 0)) return null;

  return (
    <Box xcss={styles.column}>
      <SectionCard title="Themes over time" aside={<Lozenge appearance="new">by Rovo</Lozenge>}>
        {themes.isLoading ? (
          <Spinner label="Loading themes" />
        ) : (
          <Stack space="space.100">
            {list.map((theme, index) => (
              // The LLM may repeat a title; the list is replaced as a whole, never reordered.
              <TrendThemeRow key={`${index}-${theme.title}`} theme={theme} />
            ))}
          </Stack>
        )}
      </SectionCard>
    </Box>
  );
};
