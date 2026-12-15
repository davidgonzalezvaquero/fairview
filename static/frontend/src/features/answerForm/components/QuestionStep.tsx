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
import { SaveError } from './SaveError';

// Question 2/3 and evidence 1/3; one column when there is no room for both.
const styles = cssMap({
  columns: {
    display: 'grid',
    gridTemplateColumns: 'minmax(0, 1fr)',
    alignItems: 'start',
    gap: token('space.200'),
    '@media (min-width: 64rem)': { gridTemplateColumns: 'minmax(0, 2fr) minmax(0, 1fr)' },
  },
  column: { minWidth: '0px' },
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

/** One question: card with actions, status messages, and its evidence panel beside it. */
export const QuestionStep = (props: QuestionStepProps): ReactElement => {
  const { assessment, question, drafts, navigation } = props;
  const draft = drafts.draftFor(question.id);
  const requiredRatings = assessment.evidenceRequiredRatings ?? [];
  const attachedCount = draft.evidence.length;

  return (
    <Box xcss={styles.columns}>
      {/* The messages sit under the card, at its width, in regions that stay mounted. */}
      <Box xcss={styles.column}>
        <Card>
          <Stack space="space.200">
            <QuestionCard
              question={question}
              draft={draft}
              isDisabled={navigation.isBusy}
              ratingHelp={requiredRatings.length > 0 ? RATING_HELP : undefined}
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
        <EvidenceStatus
          rating={draft.rating}
          requiredRatings={requiredRatings}
          attachedCount={attachedCount}
        />
        <SaveError saveState={drafts.saveState} />
      </Box>
      <Box xcss={styles.column}>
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
