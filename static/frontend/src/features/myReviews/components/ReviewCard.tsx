import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import Lozenge from '@atlaskit/lozenge';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { MyReviewCardView } from '@shared/types';
import type { ReactElement } from 'react';
import { SampleLabel } from '../../../components/SampleLabel';
import { formatDate, formatPeriod } from '../../reviews/utils/format';
import { TaskRow } from './TaskRow';

const styles = cssMap({
  card: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border.information'),
    borderRadius: token('radius.large'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.200'),
  },
});

export interface ReviewCardProps {
  readonly review: MyReviewCardView;
  readonly onOpenAssessment: (assignmentId: string) => void;
}

export const ReviewCard = ({ review, onOpenAssessment }: ReviewCardProps): ReactElement => (
  <Box xcss={styles.card}>
    <Stack space="space.150">
      <Inline space="space.200" spread="space-between" alignBlock="start">
        <Stack space="space.050">
          <Inline space="space.100" alignBlock="center" shouldWrap>
            <Heading as="h2" size="medium">
              {review.reviewName}
            </Heading>
            {review.isSample && <SampleLabel />}
          </Inline>
          <Text size="small" color="color.text.subtle">
            Your work from {formatPeriod(review.periodFrom, review.periodTo)} · answer by{' '}
            {formatDate(review.windowCloses)}
          </Text>
        </Stack>
        <Lozenge appearance="moved">{`${review.pendingCount} pending`}</Lozenge>
      </Inline>
      <Stack>
        {review.tasks.map((task, index) => (
          <TaskRow
            key={task.assignmentId}
            task={task}
            isPrimary={index === 0}
            onOpen={onOpenAssessment}
          />
        ))}
      </Stack>
    </Stack>
  </Box>
);
