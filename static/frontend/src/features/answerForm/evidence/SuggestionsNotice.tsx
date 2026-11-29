import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import Spinner from '@atlaskit/spinner/spinner';
import type { ReactElement } from 'react';
import type { EvidenceSuggestionsState } from './useEvidenceSuggestions';

export interface SuggestionsNoticeProps {
  readonly suggestions: EvidenceSuggestionsState;
}

const messageFor = ({ status, items }: EvidenceSuggestionsState): string | undefined => {
  if (status === 'loading') return 'Looking for evidence…';
  if (status === 'error') return "Suggestions couldn't be loaded.";
  return items.length === 0 ? 'No suggestions found.' : undefined;
};

/** Always mounted so screen readers announce the changes. */
export const SuggestionsNotice = ({ suggestions }: SuggestionsNoticeProps): ReactElement => {
  const message = messageFor(suggestions);
  return (
    <Box role="status">
      {message && (
        <Inline space="space.100" alignBlock="center">
          {suggestions.status === 'loading' && <Spinner size="small" />}
          <Text color="color.text.subtle">{message}</Text>
        </Inline>
      )}
    </Box>
  );
};
