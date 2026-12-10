import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import { IconButton } from '@atlaskit/button/new';
import CrossModule from '@atlaskit/icon/core/cross';
import { RovoSparkle } from '../../../components/RovoSparkle';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { useQuestionSuggestions } from '../hooks/useQuestionSuggestions';
import { RovoBriefForm } from './RovoBriefForm';
import { atlaskitIcon } from './atlaskitIcon';
import { RovoRefineForm } from './RovoRefineForm';
import { SuggestionFooter } from './SuggestionFooter';
import { SuggestionResults } from './SuggestionResults';
import { RovoStatus } from './RovoStatus';

// A side column split from the list by a rule, not a card inside the wizard card (P-1, P-2).
const CrossIcon = atlaskitIcon(CrossModule);

const styles = cssMap({
  panel: {
    borderInlineStartWidth: token('border.width'),
    borderInlineStartStyle: 'solid',
    borderInlineStartColor: token('color.border'),
    paddingInlineStart: token('space.300'),
  },
  brief: { overflowWrap: 'anywhere', whiteSpace: 'pre-line' },
});

export interface RovoQuestionsPanelProps {
  readonly api: FairviewApi;
  readonly formQuestions: readonly ReviewQuestionInput[];
  readonly onAdd: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onReplace: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onClose: () => void;
}

export const RovoQuestionsPanel = ({
  api,
  formQuestions,
  onAdd,
  onReplace,
  onClose,
}: RovoQuestionsPanelProps): ReactElement => {
  const rovo = useQuestionSuggestions(api, formQuestions, onAdd, onReplace);
  const isBusy = rovo.status === 'loading';

  return (
    <Box xcss={styles.panel}>
      <Stack space="space.150">
        <Inline space="space.100" spread="space-between" alignBlock="center">
          <Inline space="space.100" alignBlock="center">
            <RovoSparkle />
            <Heading as="h3" size="xsmall">
              Draft questions with Rovo
            </Heading>
          </Inline>
          <IconButton
            appearance="subtle"
            spacing="compact"
            icon={CrossIcon}
            label="Close"
            onClick={onClose}
          />
        </Inline>
        <Text>
          Describe what you want to learn from this review. Rovo suggests questions on the 1–5
          scale; you choose which ones to use. Don&apos;t include people&apos;s names.
        </Text>
        {rovo.hasGenerated ? (
          // The brief stays as plain text: no chat bubbles (P-2). Changes go through the form below.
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
