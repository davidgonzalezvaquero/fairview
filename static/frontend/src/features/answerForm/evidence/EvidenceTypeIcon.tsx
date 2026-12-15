import { cssMap } from '@atlaskit/css';
import { ConfluenceIcon } from '@atlaskit/logo/confluence-icon';
import { JiraIcon } from '@atlaskit/logo/jira-icon';
import { LoomIcon } from '@atlaskit/logo/loom/icon';
import { Box } from '@atlaskit/primitives/compiled/box';
import type { ReactElement } from 'react';
import type { EvidenceIconKind } from './evidenceTypeLabel';

// Without it the inline SVG sits on the text baseline, above the caption.
const styles = cssMap({ icon: { display: 'flex' } });

const ICONS = { jira: JiraIcon, confluence: ConfluenceIcon, loom: LoomIcon } as const;

/** Decorative: the caption next to it names the type. */
export const EvidenceTypeIcon = ({ kind }: { readonly kind: EvidenceIconKind }): ReactElement => {
  const Icon = ICONS[kind];
  return (
    <Box as="span" xcss={styles.icon} aria-hidden>
      <Icon size="xxsmall" />
    </Box>
  );
};
