import type { InsightKpisView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatPercent, formatSigned, GAP_DETAIL } from '../utils/format';
import { KpiCard } from './KpiCard';
import { KpiRow } from './KpiRow';

export interface InsightKpisProps {
  readonly kpis: InsightKpisView;
}

export const InsightKpis = ({ kpis }: InsightKpisProps): ReactElement => {
  const { completion, ratingsWithEvidence, selfPeersGap, peerReviewsSubmitted } = kpis;
  const extreme = ratingsWithEvidence?.extremePercentage ?? null;
  const direction = selfPeersGap?.direction;

  return (
    <KpiRow>
      <KpiCard
        label="Reviews completed"
        value={formatPercent(completion.percentage)}
        detail={`${completion.submitted} of ${completion.expected}`}
      />
      {ratingsWithEvidence && (
        <KpiCard
          label="Ratings with evidence"
          value={formatPercent(ratingsWithEvidence.percentage)}
          detail={extreme === null ? undefined : `${extreme}% of 1s and 5s`}
        />
      )}
      {selfPeersGap && (
        <KpiCard
          label="Self vs peers gap"
          value={formatSigned(selfPeersGap.value)}
          detail={selfPeersGap.reading ?? (direction ? GAP_DETAIL[direction] : undefined)}
        />
      )}
      <KpiCard
        label="Peer reviews submitted"
        value={`${peerReviewsSubmitted.submitted} / ${peerReviewsSubmitted.expected}`}
        detail={`${peerReviewsSubmitted.notSubmitted} not submitted`}
      />
    </KpiRow>
  );
};
