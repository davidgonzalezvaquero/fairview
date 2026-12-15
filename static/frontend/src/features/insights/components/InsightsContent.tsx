import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReviewInsightsView, ReviewThemesView } from '@shared/types';
import type { ReactElement } from 'react';
import type { RemoteResult } from '../../../hooks/useRemoteResult';
import { InsightKpis } from './InsightKpis';
import { ProjectHeatmap } from './ProjectHeatmap';
import { RatingsByUser } from './RatingsByUser';
import { CompetencyPairsChart } from './CompetencyPairsChart';
import { RecurringThemes } from './RecurringThemes';
import { ReviewerCalibration } from './ReviewerCalibration';

// The themes card sizes itself as a row item: without a row its basis would become a height.
const styles = cssMap({ row: { display: 'flex' } });

export interface InsightsContentProps {
  readonly view: ReviewInsightsView;
  readonly themes: RemoteResult<ReviewThemesView>;
  readonly focusPersonKey?: string;
  readonly onViewAnswers: (personKey: string) => void;
}

export const InsightsContent = (props: InsightsContentProps): ReactElement => {
  const { view } = props;
  // The backend sends `hiddenPeople` only when aggregates are visible.
  const notice = view.aggregatesHidden
    ? 'Groups under 3 people are hidden.'
    : view.hiddenPeople?.text;
  return (
    <Stack space="space.200">
      {notice && <SectionMessage appearance="information">{notice}</SectionMessage>}
      {view.kpis && <InsightKpis kpis={view.kpis} />}
      {view.competencies && view.competencies.length > 0 && (
        <CompetencyPairsChart competencies={view.competencies} />
      )}
      <Box xcss={styles.row}>
        <RecurringThemes themes={props.themes} />
      </Box>
      {view.projects && view.projects.rows.length > 0 && <ProjectHeatmap heatmap={view.projects} />}
      {view.calibration && view.calibration.groups.length > 0 && (
        <ReviewerCalibration calibration={view.calibration} />
      )}
      <RatingsByUser
        people={view.people}
        focusPersonKey={props.focusPersonKey}
        onViewAnswers={props.onViewAnswers}
      />
    </Stack>
  );
};
