import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { QuestionSuggestion } from '@shared/types';
import type { ReactElement } from 'react';
import { SuggestionCard } from './SuggestionCard';
import { summaryLine } from './suggestionText';

const styles = cssMap({
  // One column of rows, the same shape as the question list (P-2).
  grid: {
    display: 'grid',
    margin: token('space.0'),
    padding: token('space.0'),
    listStyleType: 'none',
  },
});

export interface SuggestionResultsProps {
  readonly suggestions: readonly QuestionSuggestion[];
  readonly selectedTitles: ReadonlySet<string>;
  readonly onToggle: (title: string) => void;
}

export const SuggestionResults = ({
  suggestions,
  selectedTitles,
  onToggle,
}: SuggestionResultsProps): ReactElement => (
  <Stack space="space.150">
    <Text>{summaryLine(suggestions)}</Text>
    <Box as="ul" xcss={styles.grid}>
      {suggestions.map((suggestion) => (
        <Box as="li" key={suggestion.title}>
          <SuggestionCard
            suggestion={suggestion}
            isSelected={selectedTitles.has(suggestion.title)}
            onToggle={() => onToggle(suggestion.title)}
          />
        </Box>
      ))}
    </Box>
  </Stack>
);
