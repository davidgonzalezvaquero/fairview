import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import type { QuestionSuggestionsState } from '../hooks/useQuestionSuggestions';
import { RovoBriefForm } from './RovoBriefForm';
import { RovoRefineForm } from './RovoRefineForm';
import { RovoStatus } from './RovoStatus';
import { SuggestionResults } from './SuggestionResults';

const styles = cssMap({
  brief: { overflowWrap: 'anywhere', whiteSpace: 'pre-line' },
});

export const RovoQuestionsBody = ({
  rovo,
}: {
  readonly rovo: QuestionSuggestionsState;
}): ReactElement => {
  const isBusy = rovo.status === 'loading';

  return (
    <Stack space="space.150">
      <Text>
        Describe what you want to learn from this review. Rovo suggests questions on the 1–5 scale;
        you choose which ones to use. Don&apos;t include people&apos;s names.
      </Text>
      {rovo.hasGenerated ? (
        // The brief stays as plain text: no chat bubbles (P-2). Changes go through the form under it.
        <Stack space="space.050">
          <Text size="small" color="color.text.subtle">
            What should this review measure?
          </Text>
          <Box xcss={styles.brief}>
            <Text>{rovo.brief}</Text>
          </Box>
        </Stack>
      ) : (
        <RovoBriefForm
          brief={rovo.brief}
          count={rovo.count}
          isBusy={isBusy}
          onBriefChange={rovo.setBrief}
          onCountChange={rovo.setCount}
          onGenerate={rovo.generate}
        />
      )}
      {rovo.hasGenerated && (
        <RovoRefineForm
          used={rovo.changes.length}
          draft={rovo.draftChange}
          isBusy={isBusy}
          onDraftChange={rovo.setDraftChange}
          onSend={rovo.sendChange}
        />
      )}
      <RovoStatus status={rovo.status} onRetry={rovo.retry} />
      {/* The skeleton takes the place of the list while Rovo works. */}
      {!isBusy && rovo.suggestions.length > 0 && (
        <SuggestionResults
          suggestions={rovo.suggestions}
          selectedTitles={rovo.selectedTitles}
          onToggle={rovo.toggle}
        />
      )}
    </Stack>
  );
};
