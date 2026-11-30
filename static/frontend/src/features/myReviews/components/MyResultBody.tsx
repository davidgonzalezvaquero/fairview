import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { MyResultDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiCard } from '../../insights/components/KpiCard';
import { KpiRow } from '../../insights/components/KpiRow';
import { SummaryByRovo } from '../../insights/summary/SummaryByRovo';
import { formatValue } from '../../insights/utils/format';
import { SelfVsPeers } from './SelfVsPeers';

export interface MyResultBodyProps {
  readonly result: MyResultDetailView;
}

/** Own results only as averages and counts: never individual peer answers (D-03). */
export const MyResultBody = ({ result }: MyResultBodyProps): ReactElement => (
  <Stack space="space.200">
    <KpiRow>
      <KpiCard label="Self-rating" value={formatValue(result.selfAverage)} />
      <KpiCard label="Peers average" value={formatValue(result.peersAverage)} />
      <KpiCard label="Evidence items" value={String(result.evidenceItems)} />
    </KpiRow>
    {result.peersHidden && (
      <Text color="color.text.subtle">Peer scores show once 3 peers answer.</Text>
    )}
    <SelfVsPeers questions={result.questions} />
    {result.summary && <SummaryByRovo summary={result.summary} />}
  </Stack>
);
