import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatDate, formatPeriod } from '../../../utils/reviewFormat';

/** `Opened on Dec 4, 2026 · Closed on Jan 20, 2027`: only the dates that already happened. */
const actualDates = (review: ReviewDetailView): string =>
  [
    review.launchedAt && `Opened on ${formatDate(review.launchedAt)}`,
    review.closedAt && `Closed on ${formatDate(review.closedAt)}`,
  ]
    .filter(Boolean)
    .join(' · ');

export const DetailsTab = ({ review }: { readonly review: ReviewDetailView }): ReactElement => (
  <Stack space="space.200">
    <Stack space="space.050">
      <Text weight="bold">Review name</Text>
      <Text>{review.name}</Text>
    </Stack>
    <Stack space="space.050">
      <Text weight="bold">Period under review</Text>
      <Text>
        {formatDate(review.periodFrom)} – {formatDate(review.periodTo)}
      </Text>
      <Text>
        The work people did between these dates is what gets reviewed. Rovo only suggests evidence
        from this period.
      </Text>
    </Stack>
    <Stack space="space.050">
      <Text weight="bold">Review window</Text>
      <Text>
        {formatPeriod(review.windowOpens, review.windowCloses)}
        {review.launchedAt && ' (planned)'}
      </Text>
      {review.launchedAt && <Text>{actualDates(review)}</Text>}
      <Text>When people can answer. The review closes automatically on the close date.</Text>
    </Stack>
    <Stack space="space.050">
      <Text weight="bold">Questions</Text>
      {review.questions.map((question, index) => (
        <Stack key={question.id} space="space.025">
          <Text size="small" color="color.text.subtle">
            {question.competency}
          </Text>
          <Text>
            {index + 1}. {question.title}
          </Text>
        </Stack>
      ))}
    </Stack>
  </Stack>
);
