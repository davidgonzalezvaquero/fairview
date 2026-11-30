import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '../components/SectionPlaceholder';
import { AssessmentPage } from '../pages/AssessmentPage';
import { CrossPeriodInsightsPage } from '../pages/CrossPeriodInsightsPage';
import { MyReviewsPage } from '../pages/MyReviewsPage';
import { ReviewsPage } from '../pages/ReviewsPage';
import type { AppDependencies } from './dependencies';

export interface SectionContentProps extends AppDependencies {
  readonly section: MenuKey;
  readonly assignmentId: string | undefined;
  readonly onOpenAssessment: (assignmentId: string) => void;
  readonly onCloseAssessment: () => void;
}

/** Route switch. `section` always comes from the menu the backend sent for this user. */
export const SectionContent = ({
  section,
  assignmentId,
  onOpenAssessment,
  onCloseAssessment,
  api,
  launchApi,
  assessmentApi,
  evidenceApi,
  insightsApi,
  crossPeriodApi,
}: SectionContentProps): ReactElement => {
  if (section === 'insights') {
    return <CrossPeriodInsightsPage api={crossPeriodApi} />;
  }

  if (section === 'reviews') {
    return <ReviewsPage api={api} launchApi={launchApi} insightsApi={insightsApi} />;
  }

  if (section === 'myReviews') {
    return assignmentId === undefined ? (
      <MyReviewsPage api={assessmentApi} onOpenAssessment={onOpenAssessment} />
    ) : (
      <AssessmentPage
        api={assessmentApi}
        evidenceApi={evidenceApi}
        assignmentId={assignmentId}
        onBack={onCloseAssessment}
      />
    );
  }

  return <SectionPlaceholder section={section} />;
};
