import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { MyResultRowView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { DataTable, TableRow } from '../../../components/DataTable';
import { SampleLabel } from '../../../components/SampleLabel';
import { ScrollArea } from '../../../components/ScrollArea';
import { formatPercent, formatValue } from '../../../utils/metricFormat';

export interface MyResultsTableProps {
  readonly results: readonly MyResultRowView[];
  /** Row that receives focus when coming back from its detail. */
  readonly focusReviewId?: string;
  readonly onView: (reviewId: string) => void;
}

export const MyResultsTable = (props: MyResultsTableProps): ReactElement => (
  <Card>
    <ScrollArea>
      <DataTable label="My results" headers={['Review', 'Self', 'Peers avg', 'Evidence', '']}>
        {props.results.map((result) => (
          <TableRow
            key={result.reviewId}
            cells={[
              <Inline key="review" space="space.100" alignBlock="center" shouldWrap>
                <Text weight="bold">{result.reviewName}</Text>
                {result.isSample && <SampleLabel />}
              </Inline>,
              <Text key="self">{formatValue(result.selfAverage)}</Text>,
              <Text key="peers">{formatValue(result.peersAverage)}</Text>,
              <Text key="evidence">{formatPercent(result.evidencePercentage)}</Text>,
              <Button
                key="view"
                spacing="compact"
                autoFocus={result.reviewId === props.focusReviewId}
                aria-label={`View: ${result.reviewName}`}
                onClick={() => props.onView(result.reviewId)}
              >
                View
              </Button>,
            ]}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </Card>
);
