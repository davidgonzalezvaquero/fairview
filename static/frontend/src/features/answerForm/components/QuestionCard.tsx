import { Label } from '@atlaskit/form';
import Heading from '@atlaskit/heading/heading';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import TextArea from '@atlaskit/textarea';
import type { AssessmentQuestionView } from '@shared/types';
import type { ReactElement, ReactNode } from 'react';
import type { AnswerDraft } from '../hooks/useAnswerDrafts';
import { RatingScale } from './RatingScale';

export interface QuestionCardProps {
  readonly question: AssessmentQuestionView;
  readonly draft: AnswerDraft;
  readonly isDisabled: boolean;
  /** Shown between the rating and the comment, as in wireframe 07. */
  readonly ratingNotice?: ReactNode;
  /** Evidence rule explained under the scale. */
  readonly ratingHelp?: string;
  readonly onChange: (change: Partial<AnswerDraft>) => void;
}

export const QuestionCard = ({
  question,
  draft,
  isDisabled,
  ratingNotice,
  ratingHelp,
  onChange,
}: QuestionCardProps): ReactElement => (
  <Stack space="space.200">
    <Stack space="space.050">
      <Heading as="h2" size="medium">
        {question.title}
      </Heading>
      {question.helpText && <Text color="color.text.subtle">{question.helpText}</Text>}
    </Stack>
    {/* One child of the outer Stack: the notice's live region is always mounted and
        adds its own top space only while it shows a message. */}
    <div>
      <RatingScale
        name={`rating-${question.id}`}
        min={question.scaleMin}
        max={question.scaleMax}
        value={draft.rating}
        isDisabled={isDisabled}
        helpText={ratingHelp}
        onChange={(rating) => onChange({ rating })}
      />
      {ratingNotice}
    </div>
    <Stack space="space.050">
      <Label htmlFor={`comment-${question.id}`}>Comment</Label>
      <TextArea
        key={question.id}
        id={`comment-${question.id}`}
        value={draft.comment}
        minimumRows={3}
        isDisabled={isDisabled}
        onChange={(event) => onChange({ comment: event.currentTarget.value })}
      />
    </Stack>
  </Stack>
);
