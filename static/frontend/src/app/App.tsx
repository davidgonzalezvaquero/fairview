import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import SectionMessageAction from '@atlaskit/section-message/section-message-action';
import Spinner from '@atlaskit/spinner/spinner';
import { token } from '@atlaskit/tokens';
import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';
import { ExternalLinkProvider } from '../components/ExternalLink';
import { AppHrefProvider, useAppHref } from '../hooks/useAppHref';
import { PageLoading } from '../components/PageLoading';
import {
  JIRA_UNAVAILABLE_TITLE,
  NOT_READY_MESSAGE,
  useCurrentUser,
} from '../features/identity/hooks/useCurrentUser';
import { PersonAnswersPage } from '../pages/PersonAnswersPage';
import { sectionOfPath } from '../types/sectionPaths';
import type { AppDependencies } from './dependencies';
import { SectionContent } from './SectionContent';
import { usePersonRoute } from './usePersonRoute';

// The menu is the native Atlassian sidebar (`static/shell`). Its Frame has a fixed height, so the
// viewport is the main area: the background fills it and longer pages scroll inside the frame.
const styles = cssMap({
  content: {
    boxSizing: 'border-box',
    minHeight: '100vh',
    padding: token('space.400'),
    // No background of its own: the Jira page shows through (white in light mode), an exception
    // to Improvements v2 §02. Cards keep their border.
    backgroundColor: 'transparent',
    '@media not all and (min-width: 48rem)': { padding: token('space.200') },
  },
});

export type AppProps = AppDependencies;

const NO_MENU: readonly MenuKey[] = [];

const ADMIN_ENTRIES: readonly MenuKey[] = ['insights', 'reviews', 'settings'];

/** Where the app opens: the first Admin entry if the user has any (D-18), else Pending reviews. */
const defaultSection = (menu: readonly MenuKey[] | undefined): MenuKey | undefined =>
  menu?.find((key) => ADMIN_ENTRIES.includes(key)) ?? menu?.[0];

export const App = (props: AppProps): ReactElement => {
  const { user, error, isJiraUnavailable, isLoading, isPreparing, retry } = useCurrentUser(
    props.api,
  );
  const person = usePersonRoute(props.navigationPort, user?.menu ?? NO_MENU);
  const { route, visit } = person;
  const appHref = useAppHref(props.navigationPort);

  // The URL only picks a section the backend put in this user's menu.
  const linked = sectionOfPath(person.pathname);
  const section = linked && user?.menu.includes(linked) ? linked : defaultSection(user?.menu);

  return (
    <ExternalLinkProvider open={props.openExternalUrl}>
      <AppHrefProvider value={appHref}>
        <Box xcss={styles.content}>
          <Stack space="space.300">
            {isPreparing ? (
              <Inline space="space.100" alignBlock="center">
                <Spinner label="Getting Fairview ready" />
                <Text>Getting Fairview ready… The first time can take up to a minute.</Text>
              </Inline>
            ) : (
              (isLoading || (user && !person.isReady)) && <PageLoading label="Loading" />
            )}
            {error && (
              <SectionMessage
                appearance={isJiraUnavailable ? 'warning' : 'error'}
                title={isJiraUnavailable ? JIRA_UNAVAILABLE_TITLE : undefined}
                actions={
                  error === NOT_READY_MESSAGE || isJiraUnavailable
                    ? [
                        <SectionMessageAction key="retry" onClick={retry}>
                          Try again
                        </SectionMessageAction>,
                      ]
                    : []
                }
              >
                {error}
              </SectionMessage>
            )}
            {route && (
              <PersonAnswersPage
                key={route.reviewId}
                api={props.insightsApi}
                route={route}
                onShowPerson={person.show}
                onBack={person.backToInsights}
                onBackToReviews={person.backToReviews}
              />
            )}
            {user && section && person.isReady && !route && (
              <SectionContent
                // The path is part of the key so that Back also leaves an open wizard.
                key={`${section}-${visit}-${person.pathname}`}
                {...props}
                section={section}
                isHrAdmin={user.menu.includes('reviews')}
                assessmentId={person.assessmentId}
                onOpenAssessment={person.openAssessment}
                onOpenPendingList={person.openPendingList}
                myResultId={person.myResultId}
                onOpenMyResult={person.openMyResult}
                onOpenMyResultsList={person.openMyResultsList}
                focusId={person.focusId}
                reviewId={person.reviewId}
                teamReviewId={person.teamReviewId}
                onOpenTeamReview={person.openTeamReview}
                onOpenInsightsList={person.openInsightsList}
                onOpenReview={person.openReview}
                onOpenReviewList={person.openReviewList}
                returnTo={person.returnTo}
                onOpenAnswers={person.open}
              />
            )}
          </Stack>
        </Box>
      </AppHrefProvider>
    </ExternalLinkProvider>
  );
};
