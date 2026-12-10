import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type {
  CompetencyTrendRowView,
  CrossPeriodReviewView,
  CrossPeriodSentenceKey,
} from '@shared/types';
import type { ReactElement } from 'react';
import { chartColors } from '../../../components/chartTokens';
import { CollapsibleCard } from '../../../components/CollapsibleCard';
import { DataTable, TableRow } from '../../../components/DataTable';
import { SummarySentence } from '../../../components/SummarySentence';
import type { Summaries } from '../../insights/hooks/useSummaries';
import { formatValue } from '../../insights/utils/format';
import { periodLabels } from '../utils/format';
import { AccessibleChart } from './AccessibleChart';
import { CompetencyMiniChart } from './CompetencyMiniChart';
import { LineLegend } from './LineLegend';

const styles = cssMap({
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: token('space.150'),
  },
});

export interface CompetencyTrendProps {
  readonly reviews: readonly CrossPeriodReviewView[];
  readonly rows: readonly CompetencyTrendRowView[];
  readonly summaries: Summaries<CrossPeriodSentenceKey>;
}

export const CompetencyTrend = ({
  reviews,
  rows,
  summaries,
}: CompetencyTrendProps): ReactElement => {
  const headers = periodLabels(reviews);
  return (
    <CollapsibleCard
      title="Ratings by competency over time"
      storageKey="crossPeriod.competencies"
      aside={
        <LineLegend
          items={[
            { label: 'Self', color: chartColors.self, dashed: true },
            { label: 'Peers avg', color: chartColors.peers },
          ]}
        />
      }
    >
      <Stack space="space.100">
        <Text size="small" color="color.text.subtle">
          Average rating per competency in each closed review. The dashed line is Self and the solid
          line is the peers average.
        </Text>
        <SummarySentence pending={summaries.pending} sentence={summaries.sentences.competencies} />
        <AccessibleChart
          label="One line chart per competency with the Self and Peers average ratings across reviews. The table below has the same values."
          table={
            <DataTable
              label="Ratings by competency over time"
              headers={['Competency', 'Series', ...headers]}
            >
              {rows.flatMap((row) =>
                [
                  { series: 'Self', values: row.selfValues },
                  { series: 'Peers avg', values: row.values },
                ].map(({ series, values }) => (
                  <TableRow
                    key={`${row.competency}-${series}`}
                    cells={[
                      <Text key="competency" weight="bold">
                        {row.competency}
                      </Text>,
                      <Text key="series">{series}</Text>,
                      ...reviews.map((review, index) => (
                        <Text key={review.reviewId}>{formatValue(values[index] ?? null)}</Text>
                      )),
                    ]}
                  />
                )),
              )}
            </DataTable>
          }
        >
          <Box xcss={styles.grid}>
            {rows.map((row) => (
              <CompetencyMiniChart key={row.competency} row={row} reviews={reviews} />
            ))}
          </Box>
        </AccessibleChart>
      </Stack>
    </CollapsibleCard>
  );
};
