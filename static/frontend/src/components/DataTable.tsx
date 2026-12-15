import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import { createContext, useContext, type ReactElement, type ReactNode } from 'react';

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
  // Wider gap between columns that hold controls and tags (People of a Draft).
  spacious: { paddingInline: token('space.150') },
  // Heat-map columns: the coloured cell fills the whole `td`, so neighbours touch (wireframe 04).
  flush: { padding: token('space.0') },
  // Read by screen readers, not shown (e.g. the `Actions` column of icon menus).
  hidden: {
    position: 'absolute',
    width: '1px',
    height: '1px',
    overflow: 'hidden',
    clipPath: 'inset(50%)',
    whiteSpace: 'nowrap',
  },
});

const SpaciousContext = createContext(false);

export interface DataTableProps {
  readonly label: string;
  /** Text, or a node for a header with a second line (`Q4 '26` over `Company 3.4`). */
  readonly headers: readonly ReactNode[];
  /** Indexes of headers read by screen readers but not shown, such as `Actions`. */
  readonly hiddenHeaders?: ReadonlySet<number>;
  /** More room between columns. */
  readonly isSpacious?: boolean;
  readonly children: ReactNode;
}

/** Small semantic table; all styling comes from ADS tokens through xcss. */
export const DataTable = ({
  label,
  headers,
  hiddenHeaders,
  isSpacious = false,
  children,
}: DataTableProps): ReactElement => (
  <Box as="table" xcss={styles.table} aria-label={label}>
    <Box as="thead" xcss={styles.section}>
      <tr>
        {headers.map((header, index) => (
          <Box
            as="th"
            // Position is the identity: the headers are fixed per render.
            key={index}
            scope="col"
            xcss={cx(styles.header, isSpacious && styles.spacious)}
          >
            {hiddenHeaders?.has(index) ? (
              <Box as="span" xcss={styles.hidden}>
                {header}
              </Box>
            ) : (
              header
            )}
          </Box>
        ))}
      </tr>
    </Box>
    <Box as="tbody" xcss={styles.section}>
      <SpaciousContext.Provider value={isSpacious}>{children}</SpaciousContext.Provider>
    </Box>
  </Box>
);

export interface TableRowProps {
  readonly cells: readonly ReactNode[];
  /** Indexes of cells rendered without padding, so their content fills the cell. */
  readonly flushCells?: ReadonlySet<number>;
}

export const TableRow = ({ cells, flushCells }: TableRowProps): ReactElement => {
  const isSpacious = useContext(SpaciousContext);
  return (
    <tr>
      {cells.map((cell, index) => (
        <Box
          as="td"
          key={index}
          xcss={cx(
            styles.cell,
            isSpacious && styles.spacious,
            flushCells?.has(index) && styles.flush,
          )}
        >
          {cell}
        </Box>
      ))}
    </tr>
  );
};
