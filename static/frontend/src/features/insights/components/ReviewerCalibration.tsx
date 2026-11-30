import Lozenge from '@atlaskit/lozenge';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewerCalibrationView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { formatPercent, formatSigned, formatValue } from '../utils/format';
import { ScrollArea } from '../../../components/ScrollArea';
import { SectionCard } from './SectionCard';

const HEADERS = [
  'Team',
  'Reviews',
  'Average given',
  'vs. other reviewers',
  'With evidence',
] as const;

/** Rows are groups of reviewers, never one reviewer (D-03, D-14). */
export const ReviewerCalibration = ({
  calibration,
}: {
  readonly calibration: ReviewerCalibrationView;
}): ReactElement => (
  <SectionCard title="Reviewer calibration" aside={<Lozenge>Visible to HR only</Lozenge>}>
    <ScrollArea>
      <DataTable label="Reviewer calibration" headers={HEADERS}>
        {calibration.groups.map((group) => (
          <TableRow
            key={group.groupName}
            cells={[
              <Text key="team" weight="bold">
                {group.groupName}
              </Text>,
              <Text key="reviews">
                {group.reviewsSubmitted} of {group.reviewsExpected}
              </Text>,
              <Text key="average">{formatValue(group.averageGiven)}</Text>,
              <Text key="versus">{formatSigned(group.vsOtherReviewers)}</Text>,
              <Text key="evidence">{formatPercent(group.evidencePercentage)}</Text>,
            ]}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </SectionCard>
);
