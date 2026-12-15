import { Box } from '@atlaskit/primitives/compiled/box';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { ReactElement } from 'react';
import { emptySearchMessage, searchCounter } from './evidencePanelCopy';
import type { EvidencePanelSearch } from './useEvidencePanelSearch';

export interface EvidenceSearchNoticeProps {
  readonly search: EvidencePanelSearch;
  /** `Ana’s` or `your`. */
  readonly owner: string;
}

const messageFor = ({ search, owner }: EvidenceSearchNoticeProps): string | undefined => {
  if (search.status === 'loading' && search.items.length === 0) return 'Searching…';
  if (search.status === 'error') return "Search couldn't be loaded.";
  if (search.status === 'ready' && search.items.length === 0) {
    return emptySearchMessage(owner, search.text, search.type);
  }
  return search.items.length > 0 ? searchCounter(search.items.length, search.total) : undefined;
};

/** Always mounted so screen readers announce the counter and the empty state. */
export const EvidenceSearchNotice = (props: EvidenceSearchNoticeProps): ReactElement => {
  const message = props.search.isSearching ? messageFor(props) : undefined;
  return <Box role="status">{message && <Text color="color.text.subtle">{message}</Text>}</Box>;
};
