import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import SectionMessage from '@atlaskit/section-message/message';
import type { ReactElement } from 'react';
import { PageLoading } from '../components/PageLoading';
import { AssessmentForm } from '../features/answerForm/AssessmentForm';
import { useAssessment } from '../features/answerForm/hooks/useAssessment';
import type { AssessmentApi } from '../ports/AssessmentApi';
import type { EvidenceApi } from '../ports/EvidenceApi';

export interface AssessmentPageProps {
  readonly api: AssessmentApi;
  readonly evidenceApi: EvidenceApi;
  readonly assignmentId: string;
  readonly onBack: () => void;
}

export const AssessmentPage = ({
  api,
  evidenceApi,
  assignmentId,
  onBack,
}: AssessmentPageProps): ReactElement => {
  const { assessment, error, isLoading } = useAssessment(api, assignmentId);

  if (isLoading) return <PageLoading label="Loading review" />;

  if (!assessment) {
    return (
      <Stack space="space.200">
        <SectionMessage appearance="error">{error}</SectionMessage>
        <Inline>
          <Button onClick={onBack}>Pending reviews</Button>
        </Inline>
      </Stack>
    );
  }

  return (
    <AssessmentForm
      key={assessment.assignmentId}
      api={api}
      evidenceApi={evidenceApi}
      assessment={assessment}
      onBack={onBack}
    />
  );
};
