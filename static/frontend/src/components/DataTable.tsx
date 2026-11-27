import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  table: { borderCollapse: 'collapse', width: '100%' },
  cell: {
    borderBottom: `${token('border.width')} solid ${token('color.border.accent.gray')}`,
    padding: token('space.100'),
    textAlign: 'left',
  },
  header: {
    borderBottom: `${token('border.width')} solid ${token('color.border.accent.gray')}`,
    fontWeight: token('font.weight.bold'),
    padding: token('space.100'),
    textAlign: 'left',
  },
});

export interface DataTableProps {
  readonly label: string;
  readonly headers: readonly string[];
  readonly children: ReactNode;
}

/** Small semantic table; all styling comes from ADS tokens through xcss. */
export const DataTable = ({ label, headers, children }: DataTableProps): ReactElement => (
  <Box xcss={styles.table}>
    <table aria-label={label} cellPadding={0} cellSpacing={0}>
      <thead>
        <tr>
          {headers.map((header) => (
            <th key={header} scope="col">
              <Box xcss={styles.header}>{header}</Box>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>{children}</tbody>
    </table>
  </Box>
);

export interface TableRowProps {
  readonly cells: readonly ReactNode[];
}

export const TableRow = ({ cells }: TableRowProps): ReactElement => (
  <tr>
    {cells.map((cell, index) => (
      <td key={index}>
        <Box xcss={styles.cell}>{cell}</Box>
      </td>
    ))}
  </tr>
);
