import Heading from '@atlaskit/heading/heading';
import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';

const LABELS: Readonly<Record<MenuKey, string>> = {
  insights: 'Insights',
  reviews: 'Performance reviews',
  pendingReviews: 'Pending reviews',
  myResults: 'My results',
  settings: 'Settings',
};

/** Fallback title for a menu entry that has no page. */
export const SectionPlaceholder = ({ section }: { readonly section: MenuKey }): ReactElement => (
  <Heading as="h2" size="large">
    {LABELS[section]}
  </Heading>
);
