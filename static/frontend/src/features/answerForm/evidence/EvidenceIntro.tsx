import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { formatShortDate } from '../utils/formatShortDate';

// Brand semantics: violet is reserved for `Suggested by Rovo`.
const styles = cssMap({
  rovo: {
    backgroundColor: token('color.background.accent.purple.subtlest'),
    borderRadius: token('radius.small'),
    paddingBlock: token('space.050'),
    paddingInline: token('space.075'),
  },
});

export interface EvidenceIntroProps {
  readonly headingId: string;
  readonly assessment: AssessmentFormView;
  readonly competency: string;
}

export const EvidenceIntro = (props: EvidenceIntroProps): ReactElement => {
  const { type, revieweeName, periodFrom, periodTo } = props.assessment;
  const owner = type === 'SELF' ? 'Your' : `${revieweeName.split(' ')[0]}'s`;
  const period = `${formatShortDate(periodFrom)} and ${formatShortDate(periodTo)}`;
  const sentence = `${owner} work between ${period} related to ${props.competency.toLowerCase()}.`;

  return (
    <Stack space="space.100">
      <Inline space="space.050" alignBlock="center" shouldWrap>
        <Box xcss={styles.rovo}>
          <Text size="small" weight="bold">
            Suggested by Rovo
          </Text>
        </Box>
        <Text size="small" color="color.text.subtle">
          from Teamwork Graph
        </Text>
      </Inline>
      <Heading as="h2" size="small" id={props.headingId}>
        Evidence for this question
      </Heading>
      <Text color="color.text.subtle">
        {sentence} Tick what supports your rating. Open any item to check it.
      </Text>
    </Stack>
  );
};
