import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import ProgressBar from '@atlaskit/progress-bar/progress-bar';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatShortDate } from '../utils/formatShortDate';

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
      <ProgressBar value={(index + 1) / total} ariaLabel={position} />
    </Stack>
  );
};
