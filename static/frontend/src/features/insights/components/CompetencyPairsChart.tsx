import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import Tooltip from '@atlaskit/tooltip/Tooltip';
import type { CompetencyPairView, ReviewSentenceKey } from '@shared/types';
import type { ReactElement } from 'react';
import { ChartLegend } from '../../../components/ChartLegend';
import { chartColors } from '../../../components/chartTokens';
import { SummarySentence } from '../../../components/SummarySentence';
import type { Summaries } from '../hooks/useSummaries';
import { formatValue } from '../utils/format';
import { RoleValue } from './RoleValue';
import { SectionCard } from './SectionCard';

const styles = cssMap({
  list: { margin: token('space.0'), padding: token('space.0'), listStyleType: 'none' },
  row: {
    display: 'grid',
    gridTemplateColumns: 'minmax(80px, 1fr) 2fr 40px',
    alignItems: 'center',
    gap: token('space.100'),
  },
  axis: { display: 'flex', justifyContent: 'space-between' },
  values: { display: 'flex', flexDirection: 'column' },
});

const LEGEND = [
  { label: 'Self', color: chartColors.self },
  { label: 'Peers avg', color: chartColors.peers },
] as const;

const SCALE = 5;
const TICKS = [0, 1, 2, 3, 4, 5] as const;

/** One bar on a neutral track, 0 to 5, with its tooltip. */
const PairBar = ({
  value,
  fill,
  tip,
}: {
  readonly value: number | null;
  readonly fill: string;
  readonly tip: string;
}): ReactElement => (
  <Tooltip content={tip}>
    <svg width="100%" height="10" viewBox="0 0 5 10" preserveAspectRatio="none" aria-hidden="true">
      <rect width={SCALE} height="10" fill={chartColors.track} />
      <rect width={value ?? 0} height="10" fill={fill} />
    </svg>
  </Tooltip>
);

/** Self bar above the peers bar. */
const PairBars = ({ pair }: { readonly pair: CompetencyPairView }): ReactElement => (
  <Stack space="space.050">
    <PairBar
      value={pair.selfAverage}
      fill={chartColors.self}
      tip={`${pair.title} · Self: ${formatValue(pair.selfAverage)}`}
    />
    <PairBar
      value={pair.peersAverage}
      fill={chartColors.peers}
      tip={`${pair.title} · Peers avg: ${formatValue(pair.peersAverage)}`}
    />
  </Stack>
);

/** Axis 0 to 5, aligned with the bar column. */
const Axis = (): ReactElement => (
  <Box xcss={styles.axis} aria-hidden="true">
    {TICKS.map((tick) => (
      <Text key={tick} size="small" color="color.text.subtle">
        {tick}
      </Text>
    ))}
  </Box>
);

export interface CompetencyPairsChartProps {
  readonly competencies: readonly CompetencyPairView[];
  readonly summaries: Summaries<ReviewSentenceKey>;
}

export const CompetencyPairsChart = ({
  competencies,
  summaries,
}: CompetencyPairsChartProps): ReactElement => (
  <SectionCard
    title="Self vs peers by competency"
    collapseKey="review.competencies"
    aside={<ChartLegend items={LEGEND} />}
  >
    <Stack space="space.100">
      <SummarySentence pending={summaries.pending} sentence={summaries.sentences.competencies} />
      <Box
        as="ul"
        xcss={styles.list}
        role="list"
        aria-label="Average rating by competency, self and peers"
      >
        <Stack space="space.100">
          {competencies.map((pair) => (
            <Box as="li" key={pair.questionId} xcss={styles.row}>
              <Text>{pair.title}</Text>
              <PairBars pair={pair} />
              <Box xcss={styles.values}>
                <RoleValue role="SELF" value={formatValue(pair.selfAverage)} />
                <RoleValue role="PEER" value={formatValue(pair.peersAverage)} />
              </Box>
            </Box>
          ))}
          <Box xcss={styles.row}>
            <Box />
            <Axis />
            <Box />
          </Box>
        </Stack>
      </Box>
      <Text size="small" color="color.text.subtle">
        Peer bars appear when at least 3 selected users have visible peer data.
      </Text>
    </Stack>
  </SectionCard>
);
