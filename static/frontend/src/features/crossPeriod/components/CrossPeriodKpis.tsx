import type {
  CrossPeriodKpisView,
  CrossPeriodReviewView,
  CrossPeriodSentenceKey,
} from '@shared/types';
import type { ReactElement } from 'react';
import { SummarySentence } from '../../../components/SummarySentence';
import type { Summaries } from '../../insights/hooks/useSummaries';
import { KpiRow } from '../../insights/components/KpiRow';
import { formatPercent, formatSigned, formatValue, GAP_DETAIL } from '../../insights/utils/format';
import { deltaText, shortLabels } from '../utils/format';
import { KpiTrendCard } from './KpiTrendCard';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
  readonly reviews: readonly CrossPeriodReviewView[];
  readonly summaries: Summaries<CrossPeriodSentenceKey>;
}

export const CrossPeriodKpis = ({
  kpis,
  reviews,
  summaries,
}: CrossPeriodKpisProps): ReactElement => {
  const { peerAverage, ratingsWithEvidence, completion, selfPeersGap } = kpis;
  const summary = (key: CrossPeriodSentenceKey): ReactElement => (
    <SummarySentence pending={summaries.pending} sentence={summaries.sentences[key]} />
  );
  const headers = shortLabels(reviews);
  const names = reviews.map((review) => review.reviewName);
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
        summary={summary('peerAverage')}
        reviewLabels={names}
        format={formatValue}
        range={range}
      />
      <KpiTrendCard
        label="Ratings with evidence"
        value={formatPercent(ratingsWithEvidence.value)}
        delta={deltaText(ratingsWithEvidence.change, previous, 'points')}
        history={ratingsWithEvidence.history}
        summary={summary('ratingsWithEvidence')}
        reviewLabels={names}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label="Completion"
        value={formatPercent(completion.value)}
        delta={deltaText(completion.change, previous, 'points')}
        history={completion.history}
        summary={summary('completion')}
        reviewLabels={names}
        format={formatPercent}
        range={range}
      />
      <KpiTrendCard
        label="Self vs peers gap"
        value={formatSigned(selfPeersGap.value)}
        delta={deltaText(selfPeersGap.change, previous, 'rating')}
        history={selfPeersGap.history}
        summary={summary('selfPeersGap')}
        reviewLabels={names}
        format={formatSigned}
        range={range}
        description={selfPeersGap.direction ? GAP_DETAIL[selfPeersGap.direction] : undefined}
      />
    </KpiRow>
  );
};
