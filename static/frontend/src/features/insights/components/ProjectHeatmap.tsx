import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ProjectHeatmapView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ContextSignal } from './ContextSignal';
import { HeatCell } from './HeatCell';
import { ScrollArea } from '../../../components/ScrollArea';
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
  <SectionCard
    title="Projects and clients"
    aside={
      <Text size="small" color="color.text.subtle">
        Average ratings of people who worked on each project
      </Text>
    }
  >
    <ScrollArea>
      <DataTable
        label="Projects and clients"
        headers={[
          'Project',
          'People',
          'Overall',
          ...heatmap.columns.map((column) => column.title),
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
              <HeatCell key="overall" cell={row.overall} />,
              ...heatmap.columns.map((column, index) => (
                <HeatCell key={column.questionId} cell={row.cells[index] ?? null} />
              )),
              <ContextSignal key="signal" signal={row.signal} />,
            ]}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </SectionCard>
);
