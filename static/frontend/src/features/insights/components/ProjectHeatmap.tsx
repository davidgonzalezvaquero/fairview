import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ProjectHeatmapView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { RelativeHeatCell } from '../../../components/RelativeHeatCell';
import { ScrollArea } from '../../../components/ScrollArea';
import { ContextSignal } from './ContextSignal';
import { HeatLegend } from '../../../components/HeatLegend';
import { SectionCard } from './SectionCard';

// ADS `Text` wraps anywhere: without a minimum width the table splits names letter by letter.
const styles = cssMap({ name: { minWidth: '120px' } });

/** Overall (index 2) plus one column per competency; Project, People and Signal keep their padding. */
const heatColumns = (competencyCount: number): ReadonlySet<number> =>
  new Set(Array.from({ length: competencyCount + 1 }, (_, index) => index + 2));

export const ProjectHeatmap = ({
  heatmap,
}: {
  readonly heatmap: ProjectHeatmapView;
}): ReactElement => (
  <SectionCard title="Projects and clients" collapseKey="review.projects">
    <Stack space="space.100">
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Text size="small" color="color.text.subtle">
          Average ratings of people who worked on each project, against the review average
        </Text>
        <HeatLegend />
      </Inline>
      <ScrollArea>
        <DataTable
          label="Projects and clients"
          headers={[
            'Project',
            'People',
            'Overall',
            ...heatmap.columns.map((column) => column.competency),
            'Signal',
          ]}
        >
          {heatmap.rows.map((row) => (
            <TableRow
              key={row.projectKey}
              flushCells={heatColumns(heatmap.columns.length)}
              cells={[
                <Box key="project" xcss={styles.name}>
                  <Text weight="bold">{row.projectName}</Text>
                </Box>,
                <Text key="people">{row.peopleCount}</Text>,
                <RelativeHeatCell
                  key="overall"
                  cell={row.overall}
                  label={`${row.projectName} · Overall`}
                />,
                ...heatmap.columns.map((column, index) => (
                  <RelativeHeatCell
                    key={column.key}
                    cell={row.cells[index] ?? null}
                    label={`${row.projectName} · ${column.competency}`}
                  />
                )),
                <ContextSignal key="signal" signal={row.signal} />,
              ]}
            />
          ))}
        </DataTable>
      </ScrollArea>
    </Stack>
  </SectionCard>
);
