import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { CrossPeriodInsightsView, CrossPeriodThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import { AppEmptyState } from '../../../components/AppEmptyState';
import type { RemoteResult } from '../../../hooks/useRemoteResult';
import { CompetencyTrend } from './CompetencyTrend';
import { CrossPeriodKpis } from './CrossPeriodKpis';
import { TeamTrend } from './TeamTrend';
import { ThemesOverTime } from './ThemesOverTime';

// The themes card sizes itself as a row item: without a row its basis would become a height.
const styles = cssMap({ row: { display: 'flex' } });

export interface CrossPeriodContentProps {
  readonly view: CrossPeriodInsightsView;
  readonly themes: RemoteResult<CrossPeriodThemesView>;
  /** Only for who has `Performance reviews` in the menu. */
  readonly onViewReviews?: () => void;
}

export const CrossPeriodContent = (props: CrossPeriodContentProps): ReactElement => {
  const { view, themes, onViewReviews } = props;
  const { reviews } = view;
  if (view.notEnoughReviews || reviews.length === 0) {
    return (
      <AppEmptyState
        illustration="insights"
        title="Trends need more than one review"
        description="Insights across reviews appear after your second closed review. Until then, you can see each review's results in its Insights tab."
        secondaryAction={
          onViewReviews && <Button onClick={onViewReviews}>View performance reviews</Button>
        }
      />
    );
  }

  return (
    <Stack space="space.200">
      {view.kpis && (
        <CrossPeriodKpis kpis={view.kpis} reviews={reviews} range={view.filters.selected.range} />
      )}
      {view.competencies.length > 0 && (
        <CompetencyTrend reviews={reviews} rows={view.competencies} />
      )}
      <Box xcss={styles.row}>
        <ThemesOverTime themes={themes} />
      </Box>
      {view.teams.length > 0 && (
        <TeamTrend
          reviews={reviews}
          rows={view.teams}
          companyAverages={view.kpis?.companyAverage.history}
        />
      )}
    </Stack>
  );
};
