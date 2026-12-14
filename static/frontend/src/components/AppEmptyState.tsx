import EmptyState from '@atlaskit/empty-state';
import type { ReactElement, ReactNode } from 'react';

// TODO(docs/PENDIENTE.md §4, fila 01): every view shares this one until Elena's illustrations arrive.
import illustration from '../assets/fairview-empty-review.svg';

export interface AppEmptyStateProps {
  readonly title: string;
  readonly description: string;
  /** `search`: the compact one for a search or filter without results. */
  readonly variant?: 'page' | 'search';
  readonly hasIllustration?: boolean;
  readonly primaryAction?: ReactNode;
  readonly secondaryAction?: ReactNode;
}

/** The empty state of every view (Improvements v2 §01). */
export const AppEmptyState = (props: AppEmptyStateProps): ReactElement => {
  const isSearch = props.variant === 'search';
  return (
    <EmptyState
      header={props.title}
      headingLevel={2}
      headingSize={isSearch ? 'xsmall' : 'medium'}
      description={props.description}
      imageUrl={props.hasIllustration === false ? undefined : illustration}
      maxImageWidth={isSearch ? 120 : 320}
      primaryAction={props.primaryAction}
      secondaryAction={props.secondaryAction}
    />
  );
};
