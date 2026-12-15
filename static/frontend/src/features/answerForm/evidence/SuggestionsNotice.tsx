import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { ReactElement } from 'react';
import { GeneratingBorder } from '../../../components/GeneratingBorder';
import type { EvidenceSuggestionsState } from './useEvidenceSuggestions';

const styles = cssMap({
  bar: {
    height: '16px',
    borderRadius: token('radius.small'),
    backgroundColor: token('color.skeleton'),
  },
  short: { width: '60%' },
  long: { width: '100%' },
});

export interface SuggestionsNoticeProps {
  readonly suggestions: EvidenceSuggestionsState;
  /** First name of the reviewee, or "your" in a self-assessment. */
  readonly owner: string;
  readonly competency: string;
}

const messageFor = ({ status, items }: EvidenceSuggestionsState): string | undefined => {
  if (status === 'error') return "Suggestions couldn't be loaded.";
  return status === 'ready' && items.length === 0 ? 'No suggestions found.' : undefined;
};

const SkeletonRows = (): ReactElement => (
  <Stack space="space.100" aria-hidden>
    <Box xcss={cx(styles.bar, styles.long)} />
    <Box xcss={cx(styles.bar, styles.long)} />
    <Box xcss={cx(styles.bar, styles.short)} />
  </Stack>
);

/** Always mounted so screen readers announce the changes. */
export const SuggestionsNotice = ({
  suggestions,
  owner,
  competency,
}: SuggestionsNoticeProps): ReactElement => {
  const isLoading = suggestions.status === 'loading';
  const message = messageFor(suggestions);
  return (
    <Box role="status">
      {isLoading && (
        <GeneratingBorder>
          <Stack space="space.100">
            <Text color="color.text.subtle">
              {`Rovo is finding ${owner} work related to ${competency}…`}
            </Text>
            <SkeletonRows />
          </Stack>
        </GeneratingBorder>
      )}
      {message && <Text color="color.text.subtle">{message}</Text>}
    </Box>
  );
};
