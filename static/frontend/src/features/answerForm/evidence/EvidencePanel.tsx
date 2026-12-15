import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { token } from '@atlaskit/tokens';
import type { AssessmentFormView, AssessmentQuestionView } from '@shared/types';
import { useId, type ReactElement } from 'react';
import type { EvidenceApi } from '../../../ports/EvidenceApi';
import { formatOwner } from '../utils/formatOwner';
import Button from '@atlaskit/button/default/button';
import { AddEvidenceLink } from './AddEvidenceLink';
import { EvidenceIntro } from './EvidenceIntro';
import { EvidenceList } from './EvidenceList';
import { EvidenceSearchBar } from './EvidenceSearchBar';
import { EvidenceSearchNotice } from './EvidenceSearchNotice';
import { EvidenceTypeFilter } from './EvidenceTypeFilter';
import { filterOptions, searchPlaceholder } from './evidencePanelCopy';
import { SuggestionsNotice } from './SuggestionsNotice';
import type { SelectedEvidence } from './types';
import { useEvidenceLink } from './useEvidenceLink';
import { useEvidencePanelSearch } from './useEvidencePanelSearch';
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
  const search = useEvidencePanelSearch(
    props.api,
    { reviewId: props.reviewId, assignmentId, questionId: props.question.id },
    suggestions,
  );
  const owner = formatOwner(props.assessment, { capitalized: false });
  const evidence = useEvidenceRows(
    search.items,
    props.selected,
    props.onChange,
    search.isSearching,
  );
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
        <EvidenceSearchBar
          value={search.text}
          placeholder={searchPlaceholder(owner)}
          isDisabled={props.isDisabled}
          onChange={search.setText}
        />
        <EvidenceTypeFilter
          options={filterOptions(search.counts, search.type)}
          active={search.type}
          onChange={search.setType}
        />
        {!search.isSearching && (
          <SuggestionsNotice
            suggestions={suggestions}
            owner={owner}
            competency={props.question.competency}
          />
        )}
        <EvidenceSearchNotice search={search} owner={owner} />
        <EvidenceList
          rows={evidence.rows}
          isChecked={evidence.isChecked}
          isDisabled={props.isDisabled}
          onToggle={evidence.toggle}
        />
        {search.canShowMore && <Button onClick={search.showMore}>Show more</Button>}
        <AddEvidenceLink link={link} isDisabled={props.isDisabled} />
      </Stack>
    </Box>
  );
};

/** Remounts per question so suggestions and the link form never leak between questions. */
export const EvidencePanel = (props: EvidencePanelProps): ReactElement => (
  <PanelContent key={`${props.assessment.assignmentId}:${props.question.id}`} {...props} />
);
