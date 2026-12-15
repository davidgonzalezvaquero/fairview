import { cssMap } from '@atlaskit/css';
import { BitbucketIcon } from '@atlaskit/logo/bitbucket-icon';
import { ConfluenceIcon } from '@atlaskit/logo/confluence-icon';
import { GoalsIcon } from '@atlaskit/logo/goals/icon';
import { JiraIcon } from '@atlaskit/logo/jira-icon';
import { LoomIcon } from '@atlaskit/logo/loom/icon';
import { Box } from '@atlaskit/primitives/compiled/box';
import type { SourcedEvidenceType } from '@shared/types';
import type { ReactElement } from 'react';

// Without it the inline SVG sits on the text baseline, above the label.
const styles = cssMap({ icon: { display: 'flex' } });

const ICONS = {
  JIRA: JiraIcon,
  CONFLUENCE: ConfluenceIcon,
  LOOM: LoomIcon,
  BITBUCKET: BitbucketIcon,
  GOAL: GoalsIcon,
} as const;

/** Logo of the application in its usual colors. Decorative: the button's name says the type. */
export const EvidenceFilterIcon = ({
  type,
}: {
  readonly type: SourcedEvidenceType;
}): ReactElement => {
  const Icon = ICONS[type];
  return (
    <Box as="span" xcss={styles.icon} aria-hidden>
      <Icon size="xxsmall" />
    </Box>
  );
};
