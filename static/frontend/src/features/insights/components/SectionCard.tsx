import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import type { ReactElement, ReactNode } from 'react';
import { Card, type CardTone } from '../../../components/Card';
import { CollapsibleCard } from '../../../components/CollapsibleCard';

export interface SectionCardProps {
  readonly title: string;
  /** Right side of the title row: legend or label. */
  readonly aside?: ReactNode;
  /** When set, the card collapses and remembers its state under this key. */
  readonly collapseKey?: string;
  /** Decorative icon before the title. */
  readonly titleIcon?: ReactNode;
  readonly tone?: CardTone;
  readonly children: ReactNode;
}

export const SectionCard = ({
  title,
  aside,
  collapseKey,
  titleIcon,
  tone,
  children,
}: SectionCardProps): ReactElement => {
  if (collapseKey) {
    return (
      <CollapsibleCard
        title={title}
        storageKey={collapseKey}
        aside={aside}
        titleIcon={titleIcon}
        tone={tone}
      >
        {children}
      </CollapsibleCard>
    );
  }
  return (
    <Card tone={tone}>
      <Stack space="space.150">
        <Inline space="space.100" spread="space-between" alignBlock="center" shouldWrap>
          <Inline space="space.100" alignBlock="center">
            {titleIcon}
            <Heading as="h2" size="small">
              {title}
            </Heading>
          </Inline>
          {aside}
        </Inline>
        {children}
      </Stack>
    </Card>
  );
};
