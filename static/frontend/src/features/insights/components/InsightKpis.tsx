import type { GapDirection, InsightKpisView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatPercent, formatSigned } from '../utils/format';
import { KpiCard } from './KpiCard';
import { KpiRow } from './KpiRow';

const GAP_DETAIL: Readonly<Record<GapDirection, string>> = {
  SELF_HIGHER: 'People rate themselves higher',
  PEERS_HIGHER: 'People rate themselves lower',
  EQUAL: 'No difference',
};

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
          detail={direction ? GAP_DETAIL[direction] : undefined}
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
