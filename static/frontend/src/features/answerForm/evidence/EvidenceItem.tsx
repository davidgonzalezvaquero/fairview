import Checkbox from '@atlaskit/checkbox/checkbox';
import { cssMap, cx } from '@atlaskit/css';
import LinkExternalIcon from '@atlaskit/icon/core/link-external';
import Link from '@atlaskit/link';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { EvidenceCandidateView } from '@shared/types';
import { useId, type ReactElement } from 'react';
import { evidenceTypeLabel } from './evidenceTypeLabel';

const styles = cssMap({
  card: {
    display: 'flex',
    alignItems: 'flex-start',
    gap: token('space.100'),
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    borderRadius: token('radius.large'),
    padding: token('space.150'),
  },
  checked: { borderColor: token('color.border.selected') },
  // External links use the URL as title: let it wrap.
  content: { minWidth: '0px', overflowWrap: 'anywhere' },
});

export interface EvidenceItemProps {
  readonly item: EvidenceCandidateView;
  readonly isChecked: boolean;
  readonly isDisabled: boolean;
  readonly onToggle: () => void;
}

export const EvidenceItem = (props: EvidenceItemProps): ReactElement => {
  const typeId = useId();
  const titleId = useId();

  return (
    <Box as="li" xcss={cx(styles.card, props.isChecked && styles.checked)}>
      <Checkbox
        aria-labelledby={`${typeId} ${titleId}`}
        isChecked={props.isChecked}
        isDisabled={props.isDisabled}
        onChange={props.onToggle}
      />
      <Box xcss={styles.content}>
        <Stack space="space.050">
          <Text size="small" id={typeId}>
            {evidenceTypeLabel(props.item)}
          </Text>
          <Text weight="medium">
            <Link id={titleId} href={props.item.url} target="_blank" rel="noopener noreferrer">
              {props.item.title} <LinkExternalIcon label="" size="small" />
            </Link>
          </Text>
        </Stack>
      </Box>
    </Box>
  );
};
