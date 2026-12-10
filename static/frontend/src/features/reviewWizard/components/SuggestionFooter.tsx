import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { ReplaceQuestionsModal } from './ReplaceQuestionsModal';

export interface SuggestionFooterProps {
  readonly selectedCount: number;
  readonly total: number;
  readonly currentCount: number;
  readonly isBusy: boolean;
  readonly isReplaceOpen: boolean;
  readonly onAdd: () => void;
  readonly onOpenReplace: () => void;
  readonly onCloseReplace: () => void;
  readonly onConfirmReplace: () => void;
}

export const SuggestionFooter = (props: SuggestionFooterProps): ReactElement => {
  const none = props.selectedCount === 0 || props.isBusy;

  return (
    <Inline space="space.150" alignBlock="center" shouldWrap>
      <Button appearance="default" isDisabled={none} onClick={props.onAdd}>
        {`Add ${props.selectedCount} to questions`}
      </Button>
      <Button appearance="subtle" isDisabled={none} onClick={props.onOpenReplace}>
        Replace current questions
      </Button>
      <Text color="color.text.subtle">{`${props.selectedCount} of ${props.total} selected`}</Text>
      <ReplaceQuestionsModal
        isOpen={props.isReplaceOpen}
        selectedCount={props.selectedCount}
        currentCount={props.currentCount}
        onConfirm={props.onConfirmReplace}
        onCancel={props.onCloseReplace}
      />
    </Inline>
  );
};
