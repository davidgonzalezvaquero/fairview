import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import type { QuestionSuggestionsState } from '../hooks/useQuestionSuggestions';

export interface SuggestionFooterProps {
  readonly rovo: QuestionSuggestionsState;
  readonly onCancel: () => void;
}

/** Modal footer. Keys keep focus from carrying over to the button that takes its place. */
export const SuggestionFooter = ({ rovo, onCancel }: SuggestionFooterProps): ReactElement => {
  const selected = rovo.selectedTitles.size;
  const none = selected === 0 || rovo.status === 'loading';

  if (rovo.isReplaceOpen) {
    return (
      <Inline space="space.100" alignBlock="center">
        <Button key="back" appearance="subtle" onClick={rovo.closeReplace}>
          Cancel
        </Button>
        <Button
          key="confirm"
          appearance="primary"
          isDisabled={selected === 0}
          onClick={rovo.confirmReplace}
        >
          Replace
        </Button>
      </Inline>
    );
  }

  const total = rovo.suggestions.length;

  return (
    <Inline space="space.100" alignBlock="center" shouldWrap>
      {total > 0 && <Text color="color.text.subtle">{`${selected} of ${total} selected`}</Text>}
      <Button key="cancel" appearance="subtle" onClick={onCancel}>
        Cancel
      </Button>
      {total > 0 && (
        <>
          <Button key="replace" isDisabled={none} onClick={rovo.openReplace}>
            Replace current questions
          </Button>
          <Button key="add" appearance="primary" isDisabled={none} onClick={rovo.addSelected}>
            {`Add ${selected} to questions`}
          </Button>
        </>
      )}
    </Inline>
  );
};
