import { Text } from '@atlaskit/primitives/compiled/text';
import type { ProjectHeatmapView } from '@shared/types';
import type { ReactElement } from 'react';
import { DataTable, TableRow } from '../../../components/DataTable';
import { ContextSignal } from './ContextSignal';
import { HeatCell } from './HeatCell';
import { ScrollArea } from '../../../components/ScrollArea';
import { SectionCard } from './SectionCard';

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
        headers={['Project', 'People', 'Overall', ...heatmap.competencies, 'Signal']}
      >
        {heatmap.rows.map((row) => (
          <TableRow
            key={row.projectKey}
            cells={[
              <Text key="project" weight="bold">
                {row.projectName}
              </Text>,
              <Text key="people">{row.peopleCount}</Text>,
              <HeatCell key="overall" cell={row.overall} />,
              ...heatmap.competencies.map((competency, index) => (
                <HeatCell key={competency} cell={row.cells[index] ?? null} />
              )),
              <ContextSignal key="signal" signal={row.signal} />,
            ]}
          />
        ))}
      </DataTable>
    </ScrollArea>
  </SectionCard>
);
