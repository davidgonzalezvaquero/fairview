import Checkbox from '@atlaskit/checkbox/checkbox';
import { cssMap } from '@atlaskit/css';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { QuestionSuggestion } from '@shared/types';
import { useId, type ReactElement } from 'react';

const styles = cssMap({
  // A row with a rule above it, like the question list; the checkbox shows the selection.
  card: {
    borderBlockStartWidth: token('border.width'),
    borderBlockStartStyle: 'solid',
    borderBlockStartColor: token('color.border'),
    paddingBlock: token('space.150'),
    minWidth: '0px',
    overflowWrap: 'anywhere',
  },
  indent: { paddingInlineStart: token('space.300') },
});

export interface SuggestionCardProps {
  readonly suggestion: QuestionSuggestion;
  readonly isSelected: boolean;
  readonly onToggle: () => void;
}

export const SuggestionCard = ({
  suggestion,
  isSelected,
  onToggle,
}: SuggestionCardProps): ReactElement => {
  const helpId = useId();

  return (
    <Box xcss={styles.card}>
      <Stack space="space.075">
        <Checkbox
          isChecked={isSelected}
          onChange={onToggle}
          aria-describedby={helpId}
          label={<Text weight="bold">{suggestion.title}</Text>}
        />
        <Box xcss={styles.indent}>
          <Stack space="space.075">
            <Text id={helpId} color="color.text.subtle" size="small">
              {suggestion.helpText}
            </Text>
            <Inline space="space.100" alignBlock="center">
              <Text size="small">{suggestion.competency}</Text>
              {suggestion.isNewCompetency && (
                <Lozenge appearance="inprogress">New competency</Lozenge>
              )}
            </Inline>
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
};
