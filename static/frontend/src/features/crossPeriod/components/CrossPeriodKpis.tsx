import type { CrossPeriodKpisView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiCard } from '../../insights/components/KpiCard';
import { KpiRow } from '../../insights/components/KpiRow';
import { formatPercent, formatSigned, formatValue, GAP_DETAIL } from '../../insights/utils/format';
import { percentChange, ratingChange } from '../utils/format';

export interface CrossPeriodKpisProps {
  readonly kpis: CrossPeriodKpisView;
}

export const CrossPeriodKpis = ({ kpis }: CrossPeriodKpisProps): ReactElement => {
  const { peerAverage, ratingsWithEvidence, completion, selfPeersGap } = kpis;
  return (
    <KpiRow>
      <KpiCard
        label="Average peer rating"
        value={formatValue(peerAverage.value)}
        detail={ratingChange(peerAverage.change)}
      />
      <KpiCard
        label="Ratings with evidence"
        value={formatPercent(ratingsWithEvidence.value)}
        detail={percentChange(ratingsWithEvidence.change)}
      />
      <KpiCard
        label="Completion"
        value={formatPercent(completion.value)}
        detail={percentChange(completion.change)}
      />
      <KpiCard
        label="Self vs peers gap"
        value={formatSigned(selfPeersGap.value)}
        detail={
          selfPeersGap.direction
            ? `${GAP_DETAIL[selfPeersGap.direction]} · ${ratingChange(selfPeersGap.change)}`
            : ratingChange(selfPeersGap.change)
        }
      />
    </KpiRow>
  );
};
