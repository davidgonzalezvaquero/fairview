import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import { useState, type ReactElement } from 'react';
import { QuestionEditor } from './QuestionEditor';
import { QuestionRowActions } from './QuestionRowActions';

const styles = cssMap({
  // Rows are separated by a rule, not boxed: the list reads as one compact table (D-21).
  row: {
    display: 'grid',
    gridTemplateColumns: 'auto minmax(0, 1fr)',
    columnGap: token('space.150'),
    alignItems: 'start',
    borderBlockStartWidth: token('border.width'),
    borderBlockStartStyle: 'solid',
    borderBlockStartColor: token('color.border'),
    paddingBlock: token('space.150'),
  },
  // Edit and the menu are narrow (P-2): they stay on the text's line at any width.
  collapsed: {
    display: 'flex',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    columnGap: token('space.200'),
    rowGap: token('space.050'),
  },
  number: { minWidth: '24px' },
  text: { minWidth: '0px', flexGrow: 1, overflowWrap: 'anywhere' },
  actions: { flexShrink: 0 },
});

export interface QuestionRowProps {
  readonly question: ReviewQuestionInput;
  readonly position: number;
  readonly isFirst: boolean;
  readonly isLast: boolean;
  readonly competencies: readonly string[];
  readonly onChange: (patch: Partial<ReviewQuestionInput>) => void;
  readonly onMove: (delta: -1 | 1) => void;
  readonly onRemove: () => void;
}

/** One question: compact by default; a row that is still blank opens straight into its fields. */
export const QuestionRow = ({
  question,
  position,
  isFirst,
  isLast,
  competencies,
  onChange,
  onMove,
  onRemove,
}: QuestionRowProps): ReactElement => {
  const [isOpen, setIsOpen] = useState(() => question.title === '' || question.competency === '');
  const actions = { position, isFirst, isLast, onMove, onRemove };

  return (
    <Box as="li" xcss={styles.row}>
      <Box xcss={styles.number}>
        <Text weight="bold">{position}</Text>
      </Box>
      {isOpen ? (
        <Stack space="space.150">
          <QuestionEditor
            question={question}
            position={position}
            competencies={competencies}
            onChange={onChange}
          />
          <Inline space="space.100" alignBlock="center">
            <Button appearance="default" spacing="compact" onClick={() => setIsOpen(false)}>
              Done
            </Button>
            <QuestionRowActions {...actions} />
          </Inline>
        </Stack>
      ) : (
        <Box xcss={styles.collapsed}>
          <Box xcss={styles.text}>
            <Stack space="space.025">
              <Text>{question.title}</Text>
              <Text color="color.text.subtle" size="small">
                {question.competency}
              </Text>
            </Stack>
          </Box>
          <Box xcss={styles.actions}>
            <QuestionRowActions {...actions} onEdit={() => setIsOpen(true)} />
          </Box>
        </Box>
      )}
    </Box>
  );
};
