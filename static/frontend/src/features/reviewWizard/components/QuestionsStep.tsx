import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import AddModule from '@atlaskit/icon/core/add';
import { Box } from '@atlaskit/primitives/compiled/box';
import ModalTransition from '@atlaskit/modal-dialog/modal-transition';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import { useState, type ReactElement } from 'react';
import { RovoSparkle } from '../../../components/RovoSparkle';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { atlaskitIcon } from '../../../components/atlaskitIcon';
import { QuestionRow } from './QuestionRow';
import { RovoQuestionsDialog } from './RovoQuestionsDialog';
import { questionsCount } from './suggestionText';

const AddIcon = atlaskitIcon(AddModule);

const styles = cssMap({
  list: {
    display: 'grid',
    margin: token('space.0'),
    padding: token('space.0'),
    listStyleType: 'none',
  },
});

export interface QuestionsStepProps {
  readonly api: FairviewApi;
  readonly questions: readonly ReviewQuestionInput[];
  /** One stable key per question, so a row keeps its open state when it moves. */
  readonly questionKeys: readonly string[];
  /** Existing competencies to pick from; HR can also type a new one. */
  readonly competencies: readonly string[];
  readonly onQuestionChange: (index: number, patch: Partial<ReviewQuestionInput>) => void;
  readonly onAdd: () => void;
  readonly onAddMany: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onReplaceAll: (questions: readonly ReviewQuestionInput[]) => void;
  readonly onRemove: (index: number) => void;
  readonly onMove: (index: number, delta: -1 | 1) => void;
}

/** Decision P-2: the question list first; Rovo opens on demand in a large modal (D-21). */
export const QuestionsStep = ({
  api,
  questions,
  questionKeys,
  competencies,
  onQuestionChange,
  onAdd,
  onAddMany,
  onReplaceAll,
  onRemove,
  onMove,
}: QuestionsStepProps): ReactElement => {
  const [isRovoOpen, setIsRovoOpen] = useState(false);
  const [addedCount, setAddedCount] = useState(0);

  const openRovo = (): void => {
    setAddedCount(0);
    setIsRovoOpen(true);
  };

  return (
    <Stack space="space.200">
      <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
        <Text color="color.text.subtle">Scale 1–5</Text>
        <Inline space="space.100" shouldWrap>
          <Button iconBefore={RovoSparkle} onClick={openRovo}>
            Suggest questions with Rovo
          </Button>
          <Button iconBefore={AddIcon} onClick={onAdd}>
            Add question
          </Button>
        </Inline>
      </Inline>
      <Box as="ol" xcss={styles.list}>
        {questions.map((question, index) => (
          <QuestionRow
            key={questionKeys[index] ?? `new-${index}`}
            question={question}
            position={index + 1}
            isFirst={index === 0}
            isLast={index === questions.length - 1}
            competencies={competencies}
            onChange={(patch) => onQuestionChange(index, patch)}
            onMove={(delta) => onMove(index, delta)}
            onRemove={() => onRemove(index)}
          />
        ))}
      </Box>
      {/* Always mounted so the message is announced when the modal closes. */}
      <div aria-live="polite">
        {addedCount > 0 && (
          <SectionMessage appearance="success" title={`${questionsCount(addedCount)} added`}>
            They&apos;re at the end of the list. Edit them like any other question.
          </SectionMessage>
        )}
      </div>
      <ModalTransition>
        {isRovoOpen && (
          <RovoQuestionsDialog
            api={api}
            formQuestions={questions}
            onAdd={(added) => {
              onAddMany(added);
              setAddedCount(added.length);
              setIsRovoOpen(false);
            }}
            onReplace={(replacement) => {
              onReplaceAll(replacement);
              setIsRovoOpen(false);
            }}
            onClose={() => setIsRovoOpen(false)}
          />
        )}
      </ModalTransition>
    </Stack>
  );
};
