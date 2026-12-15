import Checkbox from '@atlaskit/checkbox/checkbox';
import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { EvidenceCandidateView } from '@shared/types';
import { useId, type ReactElement } from 'react';
import { ExternalLink } from '../../../components/ExternalLink';
import { EvidenceTypeIcon } from './EvidenceTypeIcon';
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
    backgroundColor: token('elevation.surface'),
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
  const label = evidenceTypeLabel(props.item);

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
          <Inline space="space.075" alignBlock="center">
            {label.icon && <EvidenceTypeIcon kind={label.icon} />}
            <Text size="small" id={typeId}>
              {label.text}
            </Text>
          </Inline>
          <Text weight="medium">
            <ExternalLink id={titleId} href={props.item.url}>
              {props.item.title}
            </ExternalLink>
          </Text>
          {props.item.detail && (
            <Text size="small" color="color.text.subtle">
              {props.item.detail}
            </Text>
          )}
        </Stack>
      </Box>
    </Box>
  );
};
