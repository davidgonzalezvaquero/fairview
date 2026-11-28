import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../components/Card';
import type { AssessmentApi } from '../../ports/AssessmentApi';
import { FormActions } from './components/FormActions';
import { FormHeader } from './components/FormHeader';
import { QuestionCard } from './components/QuestionCard';
import { QuestionProgress } from './components/QuestionProgress';
import { useAnswerDrafts } from './hooks/useAnswerDrafts';
import { useFormNavigation } from './hooks/useFormNavigation';

export interface AssessmentFormProps {
  readonly api: AssessmentApi;
  readonly assessment: AssessmentFormView;
  readonly onBack: () => void;
}

/** One question per screen with autosave. Mount with `key={assignmentId}`. */
export const AssessmentForm = ({ api, assessment, onBack }: AssessmentFormProps): ReactElement => {
  const drafts = useAnswerDrafts(api, assessment);
  const navigation = useFormNavigation({ api, assessment, flush: drafts.flush, onBack });
  const question = assessment.questions[navigation.index];
  const saveError = drafts.saveState.kind === 'error' ? drafts.saveState.message : undefined;
  const error = navigation.submitError ?? saveError;

  return (
    <Stack space="space.200">
      <FormHeader assessment={assessment} onBack={navigation.leave} />
      {error && <SectionMessage appearance="error">{error}</SectionMessage>}
      {question && (
        <>
          <QuestionProgress
            assessment={assessment}
            index={navigation.index}
            competency={question.competency}
          />
          <Card>
            <Stack space="space.200">
              <QuestionCard
                question={question}
                draft={drafts.draftFor(question.id)}
                isDisabled={navigation.isBusy}
                onChange={(change) => drafts.update(question.id, change)}
              />
              <FormActions
                navigation={navigation}
                isLast={navigation.index === assessment.questions.length - 1}
                saveState={drafts.saveState}
              />
            </Stack>
          </Card>
        </>
      )}
    </Stack>
  );
};
