import Button from '@atlaskit/button/default/button';
import { cssMap, cx } from '@atlaskit/css';
import AddModule from '@atlaskit/icon/core/add';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReviewQuestionInput } from '@shared/types';
import { useState, type ReactElement } from 'react';
import { RovoSparkle } from '../../../components/RovoSparkle';
import type { FairviewApi } from '../../../ports/FairviewApi';
import { atlaskitIcon } from './atlaskitIcon';
import { QuestionRow } from './QuestionRow';
import { RovoQuestionsPanel } from './RovoQuestionsPanel';

const AddIcon = atlaskitIcon(AddModule);

const styles = cssMap({
  // The list is the main content; Rovo sits beside it and drops below it on narrow screens.
  layout: {
    display: 'flex',
    flexWrap: 'wrap',
    alignItems: 'flex-start',
    gap: token('space.300'),
  },
  // Open, Rovo takes about half the card: the brief and the suggestions need room to read.
  main: { flexGrow: 1, flexShrink: 1, flexBasis: '360px', minWidth: '0px' },
  side: { flexGrow: 1, flexShrink: 1, flexBasis: '340px', minWidth: '0px' },
  // Closed but mounted: the suggestions and the 5-change count of D-21 survive a close.
  hidden: { display: 'none' },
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

/** Decision P-2: the question list first; Rovo is a side column opened on demand (D-21). */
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

  return (
    <Box xcss={styles.layout}>
      <Box xcss={styles.main}>
        <Stack space="space.200">
          <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
            <Text color="color.text.subtle">Scale 1–5</Text>
            <Inline space="space.100" shouldWrap>
              {!isRovoOpen && (
                <Button iconBefore={RovoSparkle} onClick={() => setIsRovoOpen(true)}>
                  Draft questions with Rovo
                </Button>
              )}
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
        </Stack>
      </Box>
      <Box xcss={cx(styles.side, !isRovoOpen && styles.hidden)}>
        <RovoQuestionsPanel
          api={api}
          formQuestions={questions}
          onAdd={onAddMany}
          onReplace={onReplaceAll}
          onClose={() => setIsRovoOpen(false)}
        />
      </Box>
    </Box>
  );
};
