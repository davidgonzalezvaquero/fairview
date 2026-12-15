import type { PersonAnswersView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiTile } from '../../../components/KpiTile';
import { KpiStrip } from '../../../components/KpiStrip';
import { formatPercent, formatSigned, formatValue } from '../../../utils/metricFormat';

export interface PersonKpisProps {
  readonly person: PersonAnswersView;
}

export const PersonKpis = ({ person }: PersonKpisProps): ReactElement => (
  <KpiStrip>
    <KpiTile label="Self average" value={formatValue(person.selfAverage)} />
    <KpiTile label="Peers average" value={formatValue(person.peersAverage)} />
    <KpiTile label="Self vs peers gap" value={formatSigned(person.gap)} />
    <KpiTile label="Ratings with evidence" value={formatPercent(person.evidencePercentage)} />
  </KpiStrip>
);
