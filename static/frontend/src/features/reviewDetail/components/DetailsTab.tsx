import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReviewDetailView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatDate } from '../../reviews/utils/format';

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
        {formatDate(review.windowOpens)} – {formatDate(review.windowCloses)}
      </Text>
      <Text>
        When people can answer. Invitations are sent when you launch; the review closes
        automatically on the close date.
      </Text>
    </Stack>
    <Stack space="space.050">
      <Text weight="bold">Questions</Text>
      {review.questions.map((question, index) => (
        <Text key={question.id}>
          {index + 1}. {question.title}
        </Text>
      ))}
    </Stack>
  </Stack>
);
