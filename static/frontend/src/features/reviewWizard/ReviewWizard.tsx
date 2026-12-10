import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import SectionMessageAction from '@atlaskit/section-message/section-message-action';
import type { ReviewDetailView } from '@shared/types';
import { useEffect, useRef, useState, type ReactElement } from 'react';
import type { FairviewApi } from '../../ports/FairviewApi';
import { useReviewDetail } from '../reviews/hooks/useReviewDetail';
import { DetailsStep } from './components/DetailsStep';
import { PeopleStep } from './components/PeopleStep';
import { QuestionsStep } from './components/QuestionsStep';
import { ReviewRules } from './components/ReviewRules';
import { WizardSteps, type WizardStep } from './components/WizardSteps';
import Breadcrumbs, { BreadcrumbsItem } from '@atlaskit/breadcrumbs';
import { cssMap } from '@atlaskit/css';
import { token } from '@atlaskit/tokens';
import { Card } from '../../components/Card';
import { useReviewWizard } from './hooks/useReviewWizard';
import { useCompetencies } from './hooks/useCompetencies';
import { useTeams } from './hooks/useTeams';
import { PageLoading } from '../../components/PageLoading';

const styles = cssMap({
  // Same gap as the page Stack, only while the save error is shown.
  saveError: { paddingBlockStart: token('space.300') },
  wizardLayout: {
    display: 'grid',
    gridTemplateColumns: '220px minmax(0, 1fr)',
    gap: token('space.300'),
    alignItems: 'start',
  },
});

const STEPS: readonly WizardStep[] = [
  { title: 'Details', subtitle: 'Name and dates' },
  { title: 'People', subtitle: 'Teams to review' },
  { title: 'Questions', subtitle: 'What people answer' },
];

export interface ReviewWizardProps {
  readonly api: FairviewApi;
  readonly reviewId?: string;
  readonly onCancel: () => void;
  readonly onSaved: (id: string) => void;
}

const WizardForm = ({
  api,
  detail,
  onCancel,
  onSaved,
}: ReviewWizardProps & { readonly detail: ReviewDetailView | undefined }): ReactElement => {
  const wizard = useReviewWizard(detail);
  const teams = useTeams(api);
  const competencies = useCompetencies(api, wizard.form.questions);
  const [active, setActive] = useState(0);
  const [visited, setVisited] = useState<readonly number[]>([0]);
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
  const headerRef = useRef<HTMLDivElement>(null);

  // Save review sits at the end of a long step: bring the error above the steps into view.
  useEffect(() => {
    if (error) headerRef.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  }, [error]);
  const { form } = wizard;

  const goTo = (index: number): void => {
    if (visited.includes(index)) setActive(index);
  };

  const next = (): void => {
    const target = active + 1;
    if (target >= STEPS.length) return;
    setVisited((current) => (current.includes(target) ? current : [...current, target]));
    setActive(target);
  };

  const save = async (): Promise<void> => {
    setError(undefined);
    setIsSaving(true);
    try {
      const result = await api.saveDraftReview({
        id: form.id,
        name: form.name,
        periodFrom: form.periodFrom,
        periodTo: form.periodTo,
        windowOpens: form.windowOpens,
        windowCloses: form.windowCloses,
        teamIds: form.teamIds,
        questions: form.questions,
      });
      setIsSaving(false);
      if (result.ok) {
        onSaved(result.value.id);
      } else {
        setError(result.error.message);
      }
    } catch {
      setIsSaving(false);
      setError('Unable to save the review');
    }
  };

  const isLastStep = active === STEPS.length - 1;

  return (
    <Stack space="space.300">
      <div ref={headerRef}>
        <Stack space="space.100">
          <Breadcrumbs label="Breadcrumb">
            <BreadcrumbsItem text="Reviews" onClick={onCancel} />
            <BreadcrumbsItem text={detail ? detail.name : 'New review'} />
          </Breadcrumbs>
          <Heading as="h1" size="large">
            {detail ? detail.name : 'New performance review'}
          </Heading>
        </Stack>
        {/* Always mounted so the save error is announced when it appears. */}
        <Box role="alert" xcss={error ? styles.saveError : undefined}>
          {error && <SectionMessage appearance="error">{error}</SectionMessage>}
        </Box>
      </div>
      {teams.error && (
        <SectionMessage
          appearance="error"
          actions={[
            <SectionMessageAction key="retry" onClick={teams.retry}>
              Try again
            </SectionMessageAction>,
          ]}
        >
          {teams.error}
        </SectionMessage>
      )}
      <Box xcss={styles.wizardLayout}>
        <Stack space="space.200">
          <WizardSteps steps={STEPS} active={active} visited={visited} onSelect={goTo} />
          <ReviewRules />
        </Stack>
        <Card>
          <Stack space="space.300">
            <Heading as="h2" size="medium">
              {STEPS[active]?.title}
            </Heading>
            {active === 0 && <DetailsStep form={form} setField={wizard.setField} />}
            {active === 1 && (
              <PeopleStep
                teams={teams.teams}
                isLoading={teams.isLoading}
                hasError={Boolean(teams.error)}
                selected={form.teamIds}
                onToggle={wizard.toggleTeam}
              />
            )}
            {active === 2 && (
              <QuestionsStep
                api={api}
                questions={form.questions}
                questionKeys={wizard.questionKeys}
                competencies={competencies.options}
                onQuestionChange={wizard.setQuestion}
                onAdd={wizard.addQuestion}
                onAddMany={wizard.addQuestions}
                onReplaceAll={wizard.replaceQuestions}
                onRemove={wizard.removeQuestion}
                onMove={wizard.moveQuestion}
              />
            )}
            <Inline space="space.100" spread="space-between">
              <Button onClick={onCancel}>Cancel</Button>
              {isLastStep ? (
                <Button
                  appearance="primary"
                  isLoading={isSaving}
                  onClick={() => {
                    void save();
                  }}
                >
                  Save review
                </Button>
              ) : (
                <Button appearance="primary" onClick={next}>
                  Next
                </Button>
              )}
            </Inline>
          </Stack>
        </Card>
      </Box>
    </Stack>
  );
};

const ReviewWizardEditor = (
  props: ReviewWizardProps & { readonly reviewId: string },
): ReactElement => {
  const { review, error, isLoading } = useReviewDetail(props.api, props.reviewId);
  if (isLoading) return <PageLoading label="Loading review" />;
  if (error) return <SectionMessage appearance="error">{error}</SectionMessage>;
  if (!review) return <SectionMessage appearance="error">Review not found</SectionMessage>;
  return <WizardForm {...props} key={props.reviewId} detail={review} />;
};

export const ReviewWizard = (props: ReviewWizardProps): ReactElement =>
  props.reviewId ? (
    <ReviewWizardEditor {...props} reviewId={props.reviewId} />
  ) : (
    <WizardForm {...props} detail={undefined} />
  );
