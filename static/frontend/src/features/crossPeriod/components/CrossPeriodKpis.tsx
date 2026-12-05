import type { CrossPeriodKpisView, CrossPeriodReviewView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiRow } from '../../insights/components/KpiRow';
import { formatPercent, formatSigned, formatValue, GAP_DETAIL } from '../../insights/utils/format';
import { deltaText, reviewHeaders } from '../utils/format';
import { KpiTrendCard } from './KpiTrendCard';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
  readonly reviews: readonly CrossPeriodReviewView[];
}

export const CrossPeriodKpis = ({ kpis, reviews }: CrossPeriodKpisProps): ReactElement => {
  const { peerAverage, ratingsWithEvidence, completion, selfPeersGap } = kpis;
  const headers = reviewHeaders(reviews);
  const first = headers[0];
  const last = headers[headers.length - 1];
  const previous = headers.length >= 2 ? (headers[headers.length - 2] ?? null) : null;
  const range = headers.length >= 2 && first && last ? `${first} → ${last}` : null;
  return (
    <KpiRow>
      <KpiTrendCard
        label="Average peer rating"
        value={formatValue(peerAverage.value)}
        delta={deltaText(peerAverage.change, previous, 'rating')}
        history={peerAverage.history}
        reviewLabels={headers}
        format={formatValue}
        range={range}
      />
      <KpiTrendCard
        label="Ratings with evidence"
        value={formatPercent(ratingsWithEvidence.value)}
        delta={deltaText(ratingsWithEvidence.change, previous, 'points')}
        history={ratingsWithEvidence.history}
        reviewLabels={headers}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label="Completion"
        value={formatPercent(completion.value)}
        delta={deltaText(completion.change, previous, 'points')}
        history={completion.history}
        reviewLabels={headers}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label="Self vs peers gap"
        value={formatSigned(selfPeersGap.value)}
        delta={deltaText(selfPeersGap.change, previous, 'rating')}
        history={selfPeersGap.history}
        reviewLabels={headers}
        format={formatSigned}
        range={range}
        description={selfPeersGap.direction ? GAP_DETAIL[selfPeersGap.direction] : undefined}
      />
    </KpiRow>
  );
};
