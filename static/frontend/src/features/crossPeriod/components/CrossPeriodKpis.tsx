import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { CrossPeriodKpisView, CrossPeriodRange, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { ChartLegend } from '../../../components/ChartLegend';
import { brand } from '../../../components/chartTokens';
import { KpiStrip, type KpiStripWidth } from '../../../components/KpiStrip';
import {
  formatGapAverage,
  formatPercent,
  formatSigned,
  formatValue,
  GAP_DETAIL,
} from '../../../utils/metricFormat';
import { deltaText, RANGE_LABEL, shortLabels, tooltipTitle } from '../utils/format';
import { KpiTrendCard } from './KpiTrendCard';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Range selected in the filter. */
  readonly range: CrossPeriodRange;
}

/** Each bar carries a period label (`Q2 '26`): more bars need wider tiles to stay legible. */
const tileWidthFor = (bars: number): KpiStripWidth =>
  bars <= 3 ? 'narrow' : bars <= 5 ? 'medium' : 'wide';

export const CrossPeriodKpis = (props: CrossPeriodKpisProps): ReactElement => {
  const { kpis, reviews } = props;
  const { teamAverage, companyAverage, ratingsWithEvidence, completion, selfPeersGap } = kpis;
  // Without a team of their own (HR admin, no team filter) the card shows the company alone.
  const shown = teamAverage ?? companyAverage;
  const headers = shortLabels(reviews);
  const names = reviews.map(tooltipTitle);
  const first = headers[0];
  const last = headers[headers.length - 1];
  const previous = reviews[reviews.length - 2]?.periodLabel ?? null;
  const range =
    headers.length >= 2 && first && last
      ? `${RANGE_LABEL[props.range]} · ${first} → ${last}`
      : null;
  // One legend for the four cards, only when some bar carries the company dot.
  const hasCompanyDots = [shown, ratingsWithEvidence, completion, selfPeersGap].some((kpi) =>
    kpi.companyHistory?.some((value) => value !== null),
  );
  return (
    <Stack space="space.100">
      {hasCompanyDots && (
        <Inline alignInline="end">
          <ChartLegend items={[{ label: 'Company average', color: brand.teal700, shape: 'dot' }]} />
        </Inline>
      )}
      <KpiStrip tileWidth={tileWidthFor(headers.length)}>
        <KpiTrendCard
          label={teamAverage ? 'Team vs company average' : 'Company average'}
          value={formatValue(shown.value)}
          delta={deltaText(shown.change, previous, 'rating')}
          history={shown.history}
          compare={shown.companyHistory}
          periods={headers}
          reviewLabels={names}
          format={formatValue}
          range={range}
          description={
            teamAverage ? `Company average ${formatValue(companyAverage.value)}` : undefined
          }
        />
        <KpiTrendCard
          label="Ratings with evidence"
          value={formatPercent(ratingsWithEvidence.value)}
          delta={deltaText(ratingsWithEvidence.change, previous, 'points')}
          history={ratingsWithEvidence.history}
          compare={ratingsWithEvidence.companyHistory}
          periods={headers}
          reviewLabels={names}
          format={formatPercent}
          range={range}
        />
        <KpiTrendCard
          label="Completion"
          value={formatPercent(completion.value)}
          delta={deltaText(completion.change, previous, 'points')}
          history={completion.history}
          compare={completion.companyHistory}
          periods={headers}
          reviewLabels={names}
          format={formatPercent}
          range={range}
        />
        <KpiTrendCard
          label="Self vs peers gap"
          value={formatGapAverage(selfPeersGap.value)}
          delta={deltaText(selfPeersGap.change, previous, 'rating')}
          history={selfPeersGap.history}
          compare={selfPeersGap.companyHistory}
          periods={headers}
          reviewLabels={names}
          format={formatSigned}
          range={range}
          description={selfPeersGap.direction ? GAP_DETAIL[selfPeersGap.direction] : undefined}
        />
      </KpiStrip>
    </Stack>
  );
};
