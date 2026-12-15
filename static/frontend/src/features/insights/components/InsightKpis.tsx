import type { InsightKpisView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatGapAverage, formatPercent, GAP_DETAIL } from '../../../utils/metricFormat';
import { KpiTile } from '../../../components/KpiTile';
import { KpiStrip } from '../../../components/KpiStrip';

export interface InsightKpisProps {
  readonly kpis: InsightKpisView;
}

export const InsightKpis = ({ kpis }: InsightKpisProps): ReactElement => {
  const { completion, ratingsWithEvidence, selfPeersGap, peerReviewsSubmitted } = kpis;
  const extreme = ratingsWithEvidence?.extremePercentage ?? null;
  const direction = selfPeersGap?.direction;

  return (
    <KpiStrip>
      <KpiTile
        label="Reviews completed"
        value={formatPercent(completion.percentage)}
        detail={`${completion.submitted} of ${completion.expected}`}
      />
      {ratingsWithEvidence && (
        <KpiTile
          label="Ratings with evidence"
          value={formatPercent(ratingsWithEvidence.percentage)}
          detail={extreme === null ? undefined : `${extreme}% of 1s and 5s`}
        />
      )}
      {selfPeersGap && (
        <KpiTile
          label="Self vs peers gap"
          value={formatGapAverage(selfPeersGap.value)}
          detail={selfPeersGap.reading ?? (direction ? GAP_DETAIL[direction] : undefined)}
        />
      )}
      <KpiTile
        label="Peer reviews submitted"
        value={`${peerReviewsSubmitted.submitted} / ${peerReviewsSubmitted.expected}`}
        detail={`${peerReviewsSubmitted.notSubmitted} not submitted`}
      />
    </KpiStrip>
  );
};
