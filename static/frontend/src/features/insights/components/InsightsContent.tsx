import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import { token } from '@atlaskit/tokens';
import type { ReviewInsightsView, ReviewSentenceKey, ReviewThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import type { RemoteResult } from '../hooks/useRemoteResult';
import type { Summaries } from '../hooks/useSummaries';
import { InsightKpis } from './InsightKpis';
import { ProjectHeatmap } from './ProjectHeatmap';
import { RatingDistribution } from './RatingDistribution';
import { RatingsByUser } from './RatingsByUser';
import { CompetencyPairsChart } from './CompetencyPairsChart';
import { RecurringThemes } from './RecurringThemes';
import { ReviewerCalibration } from './ReviewerCalibration';

const styles = cssMap({
  // Distribution and themes share a row; either one takes it all when alone.
  pair: { display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: token('space.200') },
});

export interface InsightsContentProps {
  readonly view: ReviewInsightsView;
  readonly themes: RemoteResult<ReviewThemesView>;
  readonly summaries: Summaries<ReviewSentenceKey>;
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const InsightsContent = (props: InsightsContentProps): ReactElement => {
  const { view } = props;
  return (
    <Stack space="space.200">
      {view.aggregatesHidden && (
        <SectionMessage appearance="information">Groups under 3 people are hidden.</SectionMessage>
      )}
      {view.kpis && <InsightKpis kpis={view.kpis} />}
      <RatingsByUser
        people={view.people}
        focusPersonKey={props.focusPersonKey}
        onViewAnswers={props.onViewAnswers}
      />
      {view.competencies && view.competencies.length > 0 && (
        <CompetencyPairsChart competencies={view.competencies} summaries={props.summaries} />
      )}
      <Box xcss={styles.pair}>
        {(view.distribution || view.hiddenPeople) && (
          <RatingDistribution distribution={view.distribution} hiddenPeople={view.hiddenPeople} />
        )}
        <RecurringThemes themes={props.themes} />
      </Box>
      {view.projects && view.projects.rows.length > 0 && <ProjectHeatmap heatmap={view.projects} />}
      {view.calibration && view.calibration.groups.length > 0 && (
        <ReviewerCalibration calibration={view.calibration} />
      )}
    </Stack>
  );
};
