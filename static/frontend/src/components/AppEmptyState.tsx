import EmptyState from '@atlaskit/empty-state';
import type { ReactElement, ReactNode } from 'react';

import insights from '../assets/fairview-empty-insights.svg';
import myResults from '../assets/fairview-empty-my-reviews.svg';
import pendingReviews from '../assets/fairview-empty-pending-reviews.svg';
import review from '../assets/fairview-empty-review.svg';
import search from '../assets/fairview-empty-reviews-people.svg';
import reviews from '../assets/fairview-empty-reviews.svg';

const ILLUSTRATIONS = { insights, myResults, pendingReviews, review, reviews } as const;

/** The view an illustration was drawn for (Improvements v2 §01). */
export type EmptyIllustration = keyof typeof ILLUSTRATIONS;

interface CommonProps {
  readonly title: string;
  readonly description: string;
  readonly primaryAction?: ReactNode;
  readonly secondaryAction?: ReactNode;
}

export type AppEmptyStateProps = CommonProps &
  (
    | { readonly variant?: 'page'; readonly illustration: EmptyIllustration }
    /** The compact one for a search or filter without results. */
    | { readonly variant: 'search'; readonly hasIllustration?: boolean }
  );

const imageOf = (props: AppEmptyStateProps): string | undefined => {
  if (props.variant !== 'search') return ILLUSTRATIONS[props.illustration];
  return props.hasIllustration === false ? undefined : search;
};

/** The empty state of every view (Improvements v2 §01). */
export const AppEmptyState = (props: AppEmptyStateProps): ReactElement => {
  const isSearch = props.variant === 'search';
  return (
    <EmptyState
      header={props.title}
      headingLevel={2}
      headingSize={isSearch ? 'xsmall' : 'medium'}
      description={props.description}
      imageUrl={imageOf(props)}
      maxImageWidth={isSearch ? 120 : 320}
      primaryAction={props.primaryAction}
      secondaryAction={props.secondaryAction}
    />
  );
};
