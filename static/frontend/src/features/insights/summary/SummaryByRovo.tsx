import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonSummaryView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { RovoItemCard } from '../../../components/RovoItemCard';
import { RovoSparkle } from '../../../components/RovoSparkle';

interface SectionProps {
  readonly title: string;
  readonly text: string;
}

const Section = ({ title, text }: SectionProps): ReactElement => (
  <RovoItemCard>
    <Stack space="space.050">
      <Heading as="h3" size="xxsmall">
        {title}
      </Heading>
      <Text as="p">{text}</Text>
    </Stack>
  </RovoItemCard>
);

export interface SummaryByRovoProps {
  readonly summary: PersonSummaryView;
}

export const SummaryByRovo = ({ summary }: SummaryByRovoProps): ReactElement => (
  <Card tone="rovo">
    <Stack space="space.100">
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
  </Card>
);
