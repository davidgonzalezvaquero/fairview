import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { QuestionSuggestion } from '@shared/types';
import type { ReactElement } from 'react';
import { SuggestionCard } from './SuggestionCard';
import { summaryLine } from './suggestionText';

// ADS AI style (P-1): discovery container, one surface card per suggestion (SuggestionCard).
const styles = cssMap({
  container: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border.discovery'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.150'),
  },
  grid: {
    display: 'grid',
    gap: token('space.100'),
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
  <Box xcss={styles.container}>
    <Stack space="space.100">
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
  </Box>
);
