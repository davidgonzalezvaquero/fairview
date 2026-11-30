import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReactElement, ReactNode } from 'react';
import { Card } from '../../../components/Card';

export interface SectionCardProps {
  readonly title: string;
  /** Right side of the title row: legend or label. */
  readonly aside?: ReactNode;
  readonly children: ReactNode;
}

export const SectionCard = ({ title, aside, children }: SectionCardProps): ReactElement => (
  <Card>
    <Stack space="space.150">
      <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
        <Heading as="h2" size="xsmall">
          {title}
        </Heading>
        {aside}
      </Inline>
      {children}
    </Stack>
  </Card>
);
