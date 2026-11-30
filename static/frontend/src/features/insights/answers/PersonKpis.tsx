import type { PersonAnswersView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiCard } from '../components/KpiCard';
import { KpiRow } from '../components/KpiRow';
import { formatPercent, formatSigned, formatValue } from '../utils/format';

export interface PersonKpisProps {
  readonly person: PersonAnswersView;
}

export const PersonKpis = ({ person }: PersonKpisProps): ReactElement => (
  <KpiRow>
    <KpiCard label="Self average" value={formatValue(person.selfAverage)} />
    <KpiCard label="Peers average" value={formatValue(person.peersAverage)} />
    <KpiCard label="Self vs peers gap" value={formatSigned(person.gap)} />
    <KpiCard label="Ratings with evidence" value={formatPercent(person.evidencePercentage)} />
  </KpiRow>
);
