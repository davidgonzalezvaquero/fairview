import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement, ReactNode } from 'react';
import { PageBreadcrumbs, type PageCrumb } from './PageBreadcrumbs';

export interface PageHeaderProps {
  readonly title: string;
  /** Above the title on detail pages; the last crumb is this page. */
  readonly breadcrumbs?: readonly PageCrumb[];
  /** Next to the title: status lozenge, sample label, role. */
  readonly titleAfter?: ReactNode;
  /** One line under the title. */
  readonly description?: string;
  /** Small grey line: dates, counts or data rules. */
  readonly meta?: ReactNode;
  /** Right side of the title: main action or filters. Wraps under the title when narrow. */
  readonly actions?: ReactNode;
}

/**
 * The one page header of the app (decision P-6): breadcrumbs, then the title with its
 * labels on the left and the actions on the right, then the metadata line.
 */
export const PageHeader = ({
  title,
  breadcrumbs,
  titleAfter,
  description,
  meta,
  actions,
}: PageHeaderProps): ReactElement => (
  <Stack space="space.100">
    {breadcrumbs && <PageBreadcrumbs crumbs={breadcrumbs} />}
    <Inline space="space.200" spread="space-between" alignBlock="end" shouldWrap>
      <Stack space="space.050">
        <Inline space="space.150" alignBlock="center" shouldWrap>
          <Heading as="h1" size="large">
            {title}
          </Heading>
          {titleAfter}
        </Inline>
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
