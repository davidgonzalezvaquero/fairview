import ModalBody from '@atlaskit/modal-dialog/modal-body';
import ModalDialog from '@atlaskit/modal-dialog/modal-dialog';
import ModalFooter from '@atlaskit/modal-dialog/modal-footer';
import ModalHeader from '@atlaskit/modal-dialog/modal-header';
import ModalTitle from '@atlaskit/modal-dialog/modal-title';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewQuestionInput } from '@shared/types';
import type { ReactElement } from 'react';
import { RovoSparkle } from '../../../components/RovoSparkle';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { useQuestionSuggestions } from '../hooks/useQuestionSuggestions';
import { RovoQuestionsBody } from './RovoQuestionsBody';
import { SuggestionFooter } from './SuggestionFooter';
import { questionsCount } from './suggestionText';

export interface RovoQuestionsDialogProps {
  readonly api: FairviewApi;
  readonly formQuestions: readonly ReviewQuestionInput[];
  readonly onAdd: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onReplace: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onClose: () => void;
}

/**
 * Mounted only while open, so closing or cancelling discards the suggestions and the 5-change
 * count (P-2). The replace confirmation is a second view of this modal, never a second modal.
 */
export const RovoQuestionsDialog = ({
  api,
  formQuestions,
  onAdd,
  onReplace,
  onClose,
}: RovoQuestionsDialogProps): ReactElement => {
  const rovo = useQuestionSuggestions(api, formQuestions, onAdd, onReplace);
  const isConfirming = rovo.isReplaceOpen;

  return (
    // A stray click outside would throw the generated questions away.
    <ModalDialog
      width="large"
      shouldCloseOnOverlayClick={false}
      onClose={isConfirming ? rovo.closeReplace : onClose}
    >
      <ModalHeader hasCloseButton>
        <ModalTitle>
          {isConfirming ? (
            'Replace current questions?'
          ) : (
            <Inline space="space.100" alignBlock="center">
              <RovoSparkle />
              Suggest questions with Rovo
            </Inline>
          )}
        </ModalTitle>
      </ModalHeader>
      <ModalBody>
        {isConfirming ? (
          <Text>
            {`The ${questionsCount(rovo.selectedTitles.size)} you selected replace the ${questionsCount(formQuestions.length)} in the list.`}
          </Text>
        ) : (
          <RovoQuestionsBody rovo={rovo} />
        )}
      </ModalBody>
      <ModalFooter>
        <SuggestionFooter rovo={rovo} onCancel={onClose} />
      </ModalFooter>
    </ModalDialog>
  );
};
