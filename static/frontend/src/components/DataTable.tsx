import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement, ReactNode } from 'react';

const styles = cssMap({
  table: { borderCollapse: 'collapse', width: '100%' },
  // The CSS reset draws thick borders around thead/tbody; the wireframes only separate rows.
  section: { borderTopStyle: 'none', borderBottomStyle: 'none' },
  header: {
    borderBottomWidth: token('border.width'),
    borderBottomStyle: 'solid',
    borderBottomColor: token('color.border'),
    color: token('color.text.subtle'),
    font: token('font.body.small'),
    fontWeight: token('font.weight.medium'),
    padding: token('space.100'),
    textAlign: 'left',
  },
  cell: {
    borderBottomWidth: token('border.width'),
    borderBottomStyle: 'solid',
    borderBottomColor: token('color.border'),
    padding: token('space.100'),
    textAlign: 'left',
    verticalAlign: 'middle',
  },
});

export interface DataTableProps {
  readonly label: string;
  readonly headers: readonly string[];
  readonly children: ReactNode;
}

/** Small semantic table; all styling comes from ADS tokens through xcss. */
export const DataTable = ({ label, headers, children }: DataTableProps): ReactElement => (
  <Box as="table" xcss={styles.table} aria-label={label}>
    <Box as="thead" xcss={styles.section}>
      <tr>
        {headers.map((header) => (
          <Box as="th" key={header} scope="col" xcss={styles.header}>
            {header}
          </Box>
        ))}
      </tr>
    </Box>
    <Box as="tbody" xcss={styles.section}>
      {children}
    </Box>
  </Box>
);

export interface TableRowProps {
  readonly cells: readonly ReactNode[];
}

export const TableRow = ({ cells }: TableRowProps): ReactElement => (
  <tr>
    {cells.map((cell, index) => (
      <Box as="td" key={index} xcss={styles.cell}>
        {cell}
      </Box>
    ))}
  </tr>
);
