import Button from '@atlaskit/button/default/button';
import { cssMap } from '@atlaskit/css';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { MyAssignmentTaskView } from '@shared/types';
import type { ReactElement } from 'react';
import { PersonAvatar } from '../../../components/PersonAvatar';

const styles = cssMap({
  row: {
    borderTopWidth: token('border.width'),
    borderTopStyle: 'solid',
    borderTopColor: token('color.border'),
    paddingBlock: token('space.150'),
  },
});

export interface TaskRowProps {
  readonly task: MyAssignmentTaskView;
  readonly isPrimary: boolean;
  readonly onOpen: (assignmentId: string) => void;
}

export const TaskRow = ({ task, isPrimary, onOpen }: TaskRowProps): ReactElement => {
  const isSelf = task.type === 'SELF';
  const title = isSelf ? 'Self-review' : task.revieweeName;
  const isStarted = task.status === 'IN_PROGRESS';
  const action = isStarted ? 'Continue' : 'Start';

  return (
    <Box xcss={styles.row}>
      <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
        <Inline space="space.150" alignBlock="center">
          <PersonAvatar name={task.revieweeName} />
          <Stack>
            <Text weight="bold">{title}</Text>
            <Text size="small" color="color.text.subtle">
              {isSelf ? 'About you · evidence optional' : 'Peer review · anonymous'}
            </Text>
          </Stack>
        </Inline>
        <Inline space="space.200" alignBlock="center">
          <Lozenge appearance={isStarted ? 'inprogress' : 'default'}>
            {isStarted ? `${task.answeredCount} of ${task.questionCount} answered` : 'Not started'}
          </Lozenge>
          <Button
            appearance={isPrimary ? 'primary' : 'default'}
            aria-label={`${action} ${title}`}
            onClick={() => onOpen(task.assignmentId)}
          >
            {action}
          </Button>
        </Inline>
      </Inline>
    </Box>
  );
};
