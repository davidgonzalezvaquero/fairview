import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement, ReactNode } from 'react';

export interface PageHeaderProps {
  readonly title: string;
  /** One line under the title. */
  readonly description?: string;
  /** Small grey line: dates, counts or data rules. */
  readonly meta?: ReactNode;
  /** Right side of the title: main action or filters. Wraps under the title when narrow. */
  readonly actions?: ReactNode;
}

/** The one page header of the app (decision P-6): title on the left, actions on the right. */
export const PageHeader = ({ title, description, meta, actions }: PageHeaderProps): ReactElement => (
  <Stack space="space.100">
    <Inline space="space.200" spread="space-between" alignBlock="end" shouldWrap>
      <Stack space="space.050">
        <Heading as="h1" size="large">
          {title}
        </Heading>
        {description && <Text color="color.text.subtle">{description}</Text>}
      </Stack>
      {actions}
    </Inline>
    {meta && (
      <Text size="small" color="color.text.subtle">
        {meta}
      </Text>
    )}
  </Stack>
);
