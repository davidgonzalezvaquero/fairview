import type { CrossPeriodKpisView, CrossPeriodRange, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiStrip } from '../../../components/KpiStrip';
import {
  formatGapAverage,
  formatPercent,
  formatSigned,
  formatValue,
  GAP_DETAIL,
} from '../../insights/utils/format';
import { deltaText, RANGE_LABEL, shortLabels, tooltipTitle } from '../utils/format';
import { KpiTrendCard } from './KpiTrendCard';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
  readonly reviews: readonly CrossPeriodReviewView[];
  /** Range selected in the filter. */
  readonly range: CrossPeriodRange;
}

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
  return (
    <KpiStrip>
      <KpiTrendCard
        label="Ratings with evidence"
        value={formatPercent(ratingsWithEvidence.value)}
        delta={deltaText(ratingsWithEvidence.change, previous, 'points')}
        history={ratingsWithEvidence.history}
        reviewLabels={names}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label={teamAverage ? 'Team vs company average' : 'Company average'}
        value={formatValue(shown.value)}
        delta={deltaText(shown.change, previous, 'rating')}
        history={shown.history}
        compare={teamAverage ? companyAverage.history : undefined}
        reviewLabels={names}
        format={formatValue}
        range={range}
        description={
          teamAverage ? `Company average ${formatValue(companyAverage.value)}` : undefined
        }
      />
      <KpiTrendCard
        label="Completion"
        value={formatPercent(completion.value)}
        delta={deltaText(completion.change, previous, 'points')}
        history={completion.history}
        reviewLabels={names}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label="Self vs peers gap"
        value={formatGapAverage(selfPeersGap.value)}
        delta={deltaText(selfPeersGap.change, previous, 'rating')}
        history={selfPeersGap.history}
        reviewLabels={names}
        format={formatSigned}
        range={range}
        description={selfPeersGap.direction ? GAP_DETAIL[selfPeersGap.direction] : undefined}
      />
    </KpiStrip>
  );
};
