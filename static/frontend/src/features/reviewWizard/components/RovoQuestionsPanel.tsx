import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { useQuestionSuggestions } from '../hooks/useQuestionSuggestions';
import { RovoBriefForm } from './RovoBriefForm';
import { RovoChat } from './RovoChat';
import { RovoRefineForm } from './RovoRefineForm';
import { SuggestionFooter } from './SuggestionFooter';
import { SuggestionResults } from './SuggestionResults';
import { RovoStatus } from './RovoStatus';

const styles = cssMap({
  panel: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border.discovery'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.200'),
  },
});

export interface RovoQuestionsPanelProps {
  readonly api: FairviewApi;
  readonly formQuestions: readonly ReviewQuestionInput[];
  readonly onAdd: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onReplace: (questions: readonly ReviewQuestionInput[]) => void;
}

export const RovoQuestionsPanel = ({
  api,
  formQuestions,
  onAdd,
  onReplace,
}: RovoQuestionsPanelProps): ReactElement => {
  const rovo = useQuestionSuggestions(api, formQuestions, onAdd, onReplace);
  const isBusy = rovo.status === 'loading';

  return (
    <Box xcss={styles.panel}>
      <Stack space="space.150">
        <Inline space="space.100" alignBlock="center">
          <Heading as="h3" size="small">
            Draft questions with Rovo
          </Heading>
          <Lozenge appearance="new">by Rovo</Lozenge>
        </Inline>
        <Text>
          Describe what you want to learn from this review. Rovo suggests questions on the 1–5
          scale; you choose which ones to use. Don&apos;t include people&apos;s names.
        </Text>
        {rovo.hasGenerated ? (
          <RovoChat brief={rovo.brief} changes={rovo.changes} />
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
        <RovoStatus status={rovo.status} addedCount={rovo.addedCount} onRetry={rovo.retry} />
        {rovo.suggestions.length > 0 && (
          <>
            <SuggestionResults
              suggestions={rovo.suggestions}
              selectedTitles={rovo.selectedTitles}
              onToggle={rovo.toggle}
            />
            <SuggestionFooter
              selectedCount={rovo.selectedTitles.size}
              total={rovo.suggestions.length}
              currentCount={formQuestions.length}
              isBusy={isBusy}
              isReplaceOpen={rovo.isReplaceOpen}
              onAdd={rovo.addSelected}
              onOpenReplace={rovo.openReplace}
              onCloseReplace={rovo.closeReplace}
              onConfirmReplace={rovo.confirmReplace}
            />
          </>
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
      </Stack>
    </Box>
  );
};
