import Button from '@atlaskit/button/default/button';
import Heading from '@atlaskit/heading/heading';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import SectionMessage from '@atlaskit/section-message/message';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReviewDetailView } from '@shared/types';
import { useState, type ReactElement } from 'react';
import type { FairviewApi } from '../../ports/FairviewApi';
import { useReviewDetail } from '../reviews/hooks/useReviewDetail';
import { DetailsStep } from './components/DetailsStep';
import { PeopleStep } from './components/PeopleStep';
import { QuestionsStep } from './components/QuestionsStep';
import { useReviewWizard } from './hooks/useReviewWizard';
import { useTeams } from './hooks/useTeams';

const STEPS = ['Details', 'People', 'Questions'] as const;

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
  const [active, setActive] = useState(0);
  const [visited, setVisited] = useState<readonly number[]>([0]);
  const [error, setError] = useState<string | undefined>();
  const [isSaving, setIsSaving] = useState(false);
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

  return (
    <Stack space="space.300">
      <Heading as="h2" size="large">
        {detail ? detail.name : 'New performance review'}
      </Heading>
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {teams.error && <SectionMessage appearance="error">{teams.error}</SectionMessage>}
      <Inline space="space.400">
        <Box>
          <Stack space="space.100">
            {STEPS.map((step, index) => (
              <Button
                key={step}
                appearance="subtle"
                isSelected={active === index}
                isDisabled={!visited.includes(index)}
                onClick={() => goTo(index)}
              >
                {step}
              </Button>
            ))}
            {/* TODO(D-11): the accordion body copy is not in the wireframes. */}
            <details>
              <summary>
                <Text weight="bold">Review rules</Text>
              </summary>
            </details>
          </Stack>
        </Box>
        <Box>
          {active === 0 && <DetailsStep form={form} setField={wizard.setField} />}
          {active === 1 && (
            <PeopleStep teams={teams.teams} selected={form.teamIds} onToggle={wizard.toggleTeam} />
          )}
          {active === 2 && (
            <QuestionsStep
              questions={form.questions}
              onQuestionChange={wizard.setQuestion}
              onAdd={wizard.addQuestion}
              onRemove={wizard.removeQuestion}
              onMove={wizard.moveQuestion}
            />
          )}
        </Box>
      </Inline>
      <Inline space="space.100">
        {active < STEPS.length - 1 && <Button onClick={next}>Next</Button>}
        <Button
          appearance="primary"
          isLoading={isSaving}
          onClick={() => {
            void save();
          }}
        >
          Save review
        </Button>
        <Button appearance="subtle" onClick={onCancel}>
          Cancel
        </Button>
      </Inline>
    </Stack>
  );
};

const ReviewWizardEditor = (props: ReviewWizardProps & { readonly reviewId: string }): ReactElement => {
  const { review, error, isLoading } = useReviewDetail(props.api, props.reviewId);
  if (isLoading) return <Spinner label="Loading review" />;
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
