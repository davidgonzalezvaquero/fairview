import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { AssessmentFormView } from '@shared/types';
import type { ReactElement } from 'react';
import type { AssessmentApi } from '../../ports/AssessmentApi';
import type { EvidenceApi } from '../../ports/EvidenceApi';
import { FormHeader } from './components/FormHeader';
import { QuestionProgress } from './components/QuestionProgress';
import { QuestionStep } from './components/QuestionStep';
import { SubmitReviewModal } from './components/SubmitReviewModal';
import { useAnswerDrafts } from './hooks/useAnswerDrafts';
import { useFormNavigation } from './hooks/useFormNavigation';

export interface AssessmentFormProps {
  readonly api: AssessmentApi;
  readonly evidenceApi: EvidenceApi;
  readonly assessment: AssessmentFormView;
  readonly onBack: () => void;
}

/** One question per screen with autosave. Mount with `key={assignmentId}`. */
export const AssessmentForm = ({
  api,
  evidenceApi,
  assessment,
  onBack,
}: AssessmentFormProps): ReactElement => {
  const drafts = useAnswerDrafts(api, assessment);
  const navigation = useFormNavigation({ api, assessment, flush: drafts.flush, onBack });
  const question = assessment.questions[navigation.index];
  const error = drafts.saveState.kind === 'error' ? drafts.saveState.message : undefined;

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
          <QuestionStep
            key={question.id}
            evidenceApi={evidenceApi}
            assessment={assessment}
            index={navigation.index}
            question={question}
            drafts={drafts}
            navigation={navigation}
          />
        </>
      )}
      <SubmitReviewModal confirmation={navigation.confirmation} />
    </Stack>
  );
};
