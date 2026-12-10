import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { MyResultDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { KpiTile } from '../../../components/KpiTile';
import { KpiStrip } from '../../../components/KpiStrip';
import { SummaryByRovo } from '../../insights/summary/SummaryByRovo';
import { formatValue } from '../../insights/utils/format';
import { SelfVsPeers } from './SelfVsPeers';

export interface MyResultBodyProps {
  readonly result: MyResultDetailView;
}

/** Own results only as averages and counts: never individual peer answers (D-03). */
export const MyResultBody = ({ result }: MyResultBodyProps): ReactElement => (
  <Stack space="space.200">
    <KpiStrip>
      <KpiTile label="Self-rating" value={formatValue(result.selfAverage)} />
      <KpiTile label="Peers average" value={formatValue(result.peersAverage)} />
      <KpiTile label="Evidence items" value={String(result.evidenceItems)} />
    </KpiStrip>
    {result.peersHidden && (
      <Text color="color.text.subtle">Peer scores show once 3 peers answer.</Text>
    )}
    <SelfVsPeers questions={result.questions} />
    {result.summary && <SummaryByRovo summary={result.summary} />}
  </Stack>
);
