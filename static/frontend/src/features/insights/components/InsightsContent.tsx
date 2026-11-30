import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import { token } from '@atlaskit/tokens';
import type { ReviewInsightsView, ReviewThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import type { RemoteResult } from '../hooks/useRemoteResult';
import { InsightKpis } from './InsightKpis';
import { ProjectHeatmap } from './ProjectHeatmap';
import { RatingDistribution } from './RatingDistribution';
import { RatingsByPerson } from './RatingsByPerson';
import { RecurringThemes } from './RecurringThemes';
import { ReviewerCalibration } from './ReviewerCalibration';

const styles = cssMap({
  // Distribution and themes share a row; either one takes it all when alone.
  pair: { display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: token('space.200') },
});

export interface InsightsContentProps {
  readonly view: ReviewInsightsView;
  readonly themes: RemoteResult<ReviewThemesView>;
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
      <RatingsByPerson
        people={view.people}
        focusPersonKey={props.focusPersonKey}
        onViewAnswers={props.onViewAnswers}
      />
      <Box xcss={styles.pair}>
        {view.distribution && <RatingDistribution distribution={view.distribution} />}
        <RecurringThemes themes={props.themes} />
      </Box>
      {view.projects && view.projects.rows.length > 0 && <ProjectHeatmap heatmap={view.projects} />}
      {view.calibration && view.calibration.groups.length > 0 && (
        <ReviewerCalibration calibration={view.calibration} />
      )}
    </Stack>
  );
};
