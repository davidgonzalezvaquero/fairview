import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { token } from '@atlaskit/tokens';
import type { AssessmentFormView, AssessmentQuestionView } from '@shared/types';
import { useId, type ReactElement } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';
import { AddEvidenceLink } from './AddEvidenceLink';
import { EvidenceIntro } from './EvidenceIntro';
import { EvidenceList } from './EvidenceList';
import { SuggestionsNotice } from './SuggestionsNotice';
import type { SelectedEvidence } from './types';
import { useEvidenceLink } from './useEvidenceLink';
import { useEvidenceRows } from './useEvidenceRows';
import { useEvidenceSuggestions } from './useEvidenceSuggestions';

export type { SelectedEvidence } from './types';

// Rovo's AI style (Improvements v2 §07).
const styles = cssMap({
  panel: {
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border.discovery'),
    borderRadius: token('radius.large'),
    backgroundColor: token('color.background.discovery'),
    padding: token('space.200'),
  },
});

export interface EvidencePanelProps {
  readonly api: EvidenceApi;
  readonly reviewId: string;
  readonly assessment: AssessmentFormView;
  readonly question: AssessmentQuestionView;
  readonly selected: readonly SelectedEvidence[];
  readonly isDisabled: boolean;
  readonly onChange: (next: readonly SelectedEvidence[]) => void;
}

const PanelContent = (props: EvidencePanelProps): ReactElement => {
  const headingId = useId();
  const { assignmentId } = props.assessment;
  const suggestions = useEvidenceSuggestions(props.api, {
    reviewId: props.reviewId,
    assignmentId,
    questionId: props.question.id,
  });
  const evidence = useEvidenceRows(suggestions.items, props.selected, props.onChange);
  const link = useEvidenceLink(props.api, assignmentId, evidence.addLink);

  return (
    <Box as="section" aria-labelledby={headingId} xcss={styles.panel}>
      <Stack space="space.150">
        <EvidenceIntro
          headingId={headingId}
          suggestions={suggestions}
          assessment={props.assessment}
          competency={props.question.competency}
        />
        <SuggestionsNotice
          suggestions={suggestions}
          owner={
            props.assessment.type === 'SELF'
              ? 'your'
              : `${props.assessment.revieweeName.split(' ')[0]}’s`
          }
          competency={props.question.competency}
        />
        <EvidenceList
          rows={evidence.rows}
          isChecked={evidence.isChecked}
          isDisabled={props.isDisabled}
          onToggle={evidence.toggle}
        />
        <AddEvidenceLink link={link} isDisabled={props.isDisabled} />
      </Stack>
    </Box>
  );
};

/** Remounts per question so suggestions and the link form never leak between questions. */
export const EvidencePanel = (props: EvidencePanelProps): ReactElement => (
  <PanelContent key={`${props.assessment.assignmentId}:${props.question.id}`} {...props} />
);
