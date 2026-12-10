import type { CrossPeriodKpisView, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiStrip } from '../../../components/KpiStrip';
import { formatPercent, formatSigned, formatValue, GAP_DETAIL } from '../../insights/utils/format';
import { deltaText, shortLabels } from '../utils/format';
import { KpiTrendCard } from './KpiTrendCard';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
  readonly reviews: readonly CrossPeriodReviewView[];
}

export const CrossPeriodKpis = ({ kpis, reviews }: CrossPeriodKpisProps): ReactElement => {
  const { peerAverage, ratingsWithEvidence, completion, selfPeersGap } = kpis;
  const headers = shortLabels(reviews);
  const names = reviews.map((review) => review.reviewName);
  const first = headers[0];
  const last = headers[headers.length - 1];
  const previous = headers.length >= 2 ? (headers[headers.length - 2] ?? null) : null;
  const range = headers.length >= 2 && first && last ? `${first} → ${last}` : null;
  return (
    <KpiStrip>
      <KpiTrendCard
        label="Average peer rating"
        value={formatValue(peerAverage.value)}
        delta={deltaText(peerAverage.change, previous, 'rating')}
        history={peerAverage.history}
        reviewLabels={names}
        format={formatValue}
        range={range}
      />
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
        value={formatSigned(selfPeersGap.value)}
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
