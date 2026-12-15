import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatShortDate } from '../utils/formatShortDate';

// ADS ProgressBar has no blue appearance, so the bar is drawn with one segment per question.
const styles = cssMap({
  track: {
    display: 'flex',
    overflow: 'hidden',
    borderRadius: token('radius.full'),
    backgroundColor: token('color.background.neutral'),
  },
  segment: { flexGrow: 1, paddingBlockStart: token('space.050') },
  done: { backgroundColor: token('color.background.brand.bold') },
});

export interface QuestionProgressProps {
  readonly assessment: AssessmentFormView;
  readonly index: number;
  readonly competency: string;
}

export const QuestionProgress = ({
  assessment,
  index,
  competency,
}: QuestionProgressProps): ReactElement => {
  const total = assessment.questions.length;
  const position = `Question ${index + 1} of ${total}`;
  const from = formatShortDate(assessment.periodFrom);
  const to = formatShortDate(assessment.periodTo);

  return (
    <Stack space="space.050">
      <Inline space="space.200" spread="space-between">
        <Text size="small" color="color.text.subtle">
          {position} · {competency}
        </Text>
        <Text size="small" color="color.text.subtle">
          {assessment.reviewName} · {from} – {to}
        </Text>
      </Inline>
      <Box
        xcss={styles.track}
        role="progressbar"
        aria-label={position}
        aria-valuemin={0}
        aria-valuemax={total}
        aria-valuenow={index + 1}
      >
        {assessment.questions.map((question, step) => (
          <Box key={question.id} xcss={cx(styles.segment, step <= index && styles.done)} />
        ))}
      </Box>
    </Stack>
  );
};
