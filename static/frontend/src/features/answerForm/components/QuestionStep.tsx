import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { token } from '@atlaskit/tokens';
import type { AssessmentFormView, AssessmentQuestionView } from '@shared/types';
import type { ReactElement } from 'react';
import { Card } from '../../../components/Card';
import type { EvidenceApi } from '../../../ports/EvidenceApi';
import { EvidencePanel } from '../evidence/EvidencePanel';
import { EvidenceStatus } from '../evidence/EvidenceStatus';
import { needsEvidence } from '../evidence/needsEvidence';
import type { AnswerDrafts } from '../hooks/useAnswerDrafts';
import type { FormNavigation } from '../hooks/useFormNavigation';
import { FormActions } from './FormActions';
import { QuestionCard } from './QuestionCard';

// Two columns that stack when the panel no longer fits beside the question.
const styles = cssMap({
  columns: { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-start', gap: token('space.200') },
  question: { flexGrow: 999, flexBasis: '380px', minWidth: '0px' },
  evidence: { flexGrow: 1, flexBasis: '280px', minWidth: '0px' },
});

// Provisional wording: the Confluence block does not give the help text.
const RATING_HELP = 'Ratings of 1 or 5 need at least one piece of evidence.';

export interface QuestionStepProps {
  readonly evidenceApi: EvidenceApi;
  readonly assessment: AssessmentFormView;
  readonly index: number;
  readonly question: AssessmentQuestionView;
  readonly drafts: AnswerDrafts;
  readonly navigation: FormNavigation;
}

export const QuestionStep = (props: QuestionStepProps): ReactElement => {
  const { assessment, question, drafts, navigation } = props;
  const draft = drafts.draftFor(question.id);
  const requiredRatings = assessment.evidenceRequiredRatings ?? [];
  const attachedCount = draft.evidence.length;

  return (
    <Box xcss={styles.columns}>
      <Box xcss={styles.question}>
        <Card>
          <Stack space="space.200">
            <QuestionCard
              question={question}
              draft={draft}
              isDisabled={navigation.isBusy}
              ratingHelp={requiredRatings.length > 0 ? RATING_HELP : undefined}
              ratingNotice={
                <EvidenceStatus
                  rating={draft.rating}
                  requiredRatings={requiredRatings}
                  attachedCount={attachedCount}
                />
              }
              onChange={(change) => drafts.update(question.id, change)}
            />
            <FormActions
              navigation={navigation}
              isLast={props.index === assessment.questions.length - 1}
              isBlocked={needsEvidence(draft.rating, requiredRatings, attachedCount)}
              saveState={drafts.saveState}
            />
          </Stack>
        </Card>
      </Box>
      <Box xcss={styles.evidence}>
        <EvidencePanel
          api={props.evidenceApi}
          reviewId={assessment.reviewId}
          assessment={assessment}
          question={question}
          selected={draft.evidence}
          isDisabled={navigation.isBusy}
          onChange={(evidence) => drafts.update(question.id, { evidence })}
        />
      </Box>
    </Box>
  );
};
