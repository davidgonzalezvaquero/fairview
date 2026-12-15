import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { EvidenceItem } from './EvidenceItem';
import { rowKey } from './matchEvidence';
import type { SelectedEvidence } from './types';

const styles = cssMap({
  list: {
    display: 'flex',
    flexDirection: 'column',
    gap: token('space.100'),
    listStyleType: 'none',
    marginBlockStart: token('space.0'),
    marginBlockEnd: token('space.0'),
    paddingInlineStart: token('space.0'),
  },
});

export interface EvidenceListProps {
  readonly rows: readonly SelectedEvidence[];
  readonly isChecked: (row: SelectedEvidence) => boolean;
  readonly isDisabled: boolean;
  readonly onToggle: (row: SelectedEvidence) => void;
}

export const EvidenceList = (props: EvidenceListProps): ReactElement | null => {
  if (props.rows.length === 0) return null;
  return (
    <Box as="ul" xcss={styles.list}>
      {props.rows.map((row) => (
        <EvidenceItem
          key={rowKey(row)}
          item={row}
          isChecked={props.isChecked(row)}
          isDisabled={props.isDisabled}
          onToggle={() => props.onToggle(row)}
        />
      ))}
    </Box>
  );
};
