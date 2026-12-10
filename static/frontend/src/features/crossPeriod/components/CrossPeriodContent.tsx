import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type {
  CrossPeriodInsightsView,
  CrossPeriodSentenceKey,
  CrossPeriodThemesView,
} from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import type { RemoteResult } from '../../insights/hooks/useRemoteResult';
import type { Summaries } from '../../insights/hooks/useSummaries';
import { CompetencyTrend } from './CompetencyTrend';
import { CrossPeriodKpis } from './CrossPeriodKpis';
import { EvidenceTrend } from './EvidenceTrend';
import { TeamTrend } from './TeamTrend';
import { ThemesOverTime } from './ThemesOverTime';

const styles = cssMap({
  // Evidence and teams share a row; either one takes it all when alone.
  pair: { display: 'flex', flexWrap: 'wrap', alignItems: 'stretch', gap: token('space.200') },
  evidence: {
    display: 'flex',
    flexDirection: 'column',
    flexGrow: 3,
    flexBasis: '360px',
    minWidth: '0px',
  },
});

export interface CrossPeriodContentProps {
  readonly view: CrossPeriodInsightsView;
  readonly themes: RemoteResult<CrossPeriodThemesView>;
  readonly summaries: Summaries<CrossPeriodSentenceKey>;
}

export const CrossPeriodContent = ({
  view,
  themes,
  summaries,
}: CrossPeriodContentProps): ReactElement => {
  const { reviews } = view;
  if (view.notEnoughReviews || reviews.length === 0) {
    return (
      <Card>
        <Text>Insights across reviews appear after your second closed review.</Text>
      </Card>
    );
  }

  return (
    <Stack space="space.200">
      {view.kpis && (
        <CrossPeriodKpis kpis={view.kpis} reviews={view.reviews} summaries={summaries} />
      )}
      {view.competencies.length > 0 && (
        <CompetencyTrend reviews={reviews} rows={view.competencies} summaries={summaries} />
      )}
      <Box xcss={styles.pair}>
        <Box xcss={styles.evidence}>
          <EvidenceTrend reviews={reviews} values={view.evidenceByReview} summaries={summaries} />
        </Box>
        <ThemesOverTime themes={themes} />
      </Box>
      {view.teams.length > 0 && <TeamTrend reviews={reviews} rows={view.teams} />}
    </Stack>
  );
};
