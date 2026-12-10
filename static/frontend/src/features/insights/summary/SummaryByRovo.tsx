import { cssMap } from '@atlaskit/css';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { PersonSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { RovoSparkle } from '../../../components/RovoSparkle';

// Ordinary card (decision P-1): Rovo is told by the label, not by a violet surface.
const styles = cssMap({
  surface: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    backgroundColor: token('elevation.surface'),
    padding: token('space.200'),
  },
});

interface SectionProps {
  readonly title: string;
  readonly text: string;
}

const Section = ({ title, text }: SectionProps): ReactElement => (
  <Stack space="space.050">
    <Heading as="h3" size="xxsmall">
      {title}
    </Heading>
    <Text as="p">{text}</Text>
  </Stack>
);

export interface SummaryByRovoProps {
  readonly summary: PersonSummaryView;
}

export const SummaryByRovo = ({ summary }: SummaryByRovoProps): ReactElement => (
  <Box xcss={styles.surface}>
    <Stack space="space.150">
      <Inline space="space.100" alignBlock="center">
        <RovoSparkle />
        <Heading as="h2" size="small">
          Summary by Rovo
        </Heading>
      </Inline>
      <Section title="Strengths" text={summary.strengths} />
      <Section title="Where to grow" text={summary.whereToGrow} />
      {summary.context.trim() !== '' && <Section title="Context" text={summary.context} />}
    </Stack>
  </Box>
);
