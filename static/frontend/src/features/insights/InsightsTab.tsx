import type { PersonSummaryView } from '@shared/types';
import { useState, type ReactElement, type ReactNode } from 'react';
import type { InsightsApi } from '../../ports/InsightsApi';
import { PersonAnswers } from './answers/PersonAnswers';
import { InsightsOverview } from './components/InsightsOverview';
import { useInsights } from './hooks/useInsights';

export interface InsightsTabProps {
  readonly api: InsightsApi;
  readonly reviewId: string;
  readonly renderSummary?: (summary: PersonSummaryView) => ReactNode;
}

/** Insights of an Open or Closed review, with the inline `View answers` panel (D-05). */
export const InsightsTab = ({ api, reviewId, renderSummary }: InsightsTabProps): ReactElement => {
  const state = useInsights(api, reviewId);
  const [personKey, setPersonKey] = useState<string | undefined>();
  const [isOpen, setIsOpen] = useState(false);

  const openPerson = (key: string): void => {
    setPersonKey(key);
    setIsOpen(true);
  };

  if (isOpen && personKey) {
    return (
      <PersonAnswers
        api={api}
        reviewId={reviewId}
        personKey={personKey}
        onBack={() => setIsOpen(false)}
        renderSummary={renderSummary}
      />
    );
  }

  // `personKey` survives closing the panel so focus returns to the row that opened it.
  return <InsightsOverview state={state} focusPersonKey={personKey} onViewAnswers={openPerson} />;
};
