import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';
import { SectionPlaceholder } from '../components/SectionPlaceholder';
import { AssessmentPage } from '../pages/AssessmentPage';
import { CrossPeriodInsightsPage } from '../pages/CrossPeriodInsightsPage';
import { MyResultsPage } from '../pages/MyResultsPage';
import { PendingReviewsPage } from '../pages/PendingReviewsPage';
import { ReviewsPage } from '../pages/ReviewsPage';
import { TeamReviewInsightsPage } from '../pages/TeamReviewInsightsPage';
import { SettingsPage } from '../pages/SettingsPage';
import type { PersonRoute } from '../types/personRoute';
import type { AppDependencies } from './dependencies';

export interface SectionContentProps extends AppDependencies {
  readonly section: MenuKey;
  readonly assignmentId: string | undefined;
  readonly onOpenAssessment: (assignmentId: string) => void;
  readonly onCloseAssessment: () => void;
  readonly reviewId: string | undefined;
  /** The team review the URL points to, in Insights. */
  readonly teamReviewId: string | undefined;
  readonly onOpenTeamReview: (reviewId: string) => void;
  readonly onOpenInsightsList: () => void;
  readonly onOpenReview: (reviewId: string) => void;
  readonly onOpenReviewList: () => void;
  readonly returnTo: PersonRoute | undefined;
  readonly onOpenAnswers: (route: PersonRoute) => void;
  /** The backend put Reviews in this user's menu. */
  readonly isHrAdmin: boolean;
}

/** Route switch. `section` always comes from the menu the backend sent for this user. */
export const SectionContent = ({
  section,
  assignmentId,
  onOpenAssessment,
  onCloseAssessment,
  reviewId,
  teamReviewId,
  onOpenTeamReview,
  onOpenInsightsList,
  onOpenReview,
  onOpenReviewList,
  returnTo,
  onOpenAnswers,
  navigationPort,
  api,
  launchApi,
  deleteApi,
  assessmentApi,
  evidenceApi,
  insightsApi,
  crossPeriodApi,
  myResultsApi,
  settingsApi,
  sampleDataApi,
  isHrAdmin,
}: SectionContentProps): ReactElement => {
  if (section === 'insights') {
    return teamReviewId === undefined ? (
      <CrossPeriodInsightsPage
        api={crossPeriodApi}
        insightsApi={insightsApi}
        onOpenTeamReview={onOpenTeamReview}
      />
    ) : (
      <TeamReviewInsightsPage
        api={insightsApi}
        reviewId={teamReviewId}
        returnTo={returnTo}
        onOpenAnswers={onOpenAnswers}
        onBack={onOpenInsightsList}
      />
    );
  }

  if (section === 'settings') {
    return <SettingsPage api={settingsApi} sampleDataApi={sampleDataApi} isHrAdmin={isHrAdmin} />;
  }

  if (section === 'reviews') {
    return (
      <ReviewsPage
        api={api}
        launchApi={launchApi}
        deleteApi={deleteApi}
        insightsApi={insightsApi}
        navigationPort={navigationPort}
        reviewId={reviewId}
        onOpenReview={onOpenReview}
        onOpenList={onOpenReviewList}
        returnTo={returnTo}
        onOpenAnswers={onOpenAnswers}
      />
    );
  }

  if (section === 'myResults') {
    return <MyResultsPage api={myResultsApi} />;
  }

  if (section === 'pendingReviews') {
    return assignmentId === undefined ? (
      <PendingReviewsPage api={assessmentApi} onOpenAssessment={onOpenAssessment} />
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
