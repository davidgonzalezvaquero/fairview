import { cssMap } from '@atlaskit/css';
import ChevronDownModule from '@atlaskit/icon/core/chevron-down';
import ChevronRightModule from '@atlaskit/icon/core/chevron-right';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import { useState, type ReactElement } from 'react';
import { Card } from '../../../components/Card';
import { atlaskitIcon } from '../../../components/atlaskitIcon';
import { REVIEW_RULES_TOPICS } from './reviewRulesTopics';
import { RuleTopic } from './RuleTopic';

const ChevronDownIcon = atlaskitIcon(ChevronDownModule);
const ChevronRightIcon = atlaskitIcon(ChevronRightModule);

const styles = cssMap({
  header: {
    width: '100%',
    textAlign: 'left',
    padding: token('space.0'),
    backgroundColor: token('color.background.neutral.subtle'),
  },
});

/** Accordion expanded by default so HR admins read the rules before launching; it can still be collapsed. */
export const ReviewRules = (): ReactElement => {
  const [isExpanded, setIsExpanded] = useState(true);
  const Chevron = isExpanded ? ChevronDownIcon : ChevronRightIcon;

  return (
    <Card>
      <Stack space="space.100">
        <Pressable
          xcss={styles.header}
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded((current) => !current)}
        >
          <Inline space="space.100" alignBlock="center">
            <Chevron label="" size="small" />
            <Text weight="bold">Review rules</Text>
          </Inline>
        </Pressable>
        {isExpanded && (
          <Stack space="space.050">
            {REVIEW_RULES_TOPICS.map((topic) => (
              <RuleTopic key={topic.title} {...topic} />
            ))}
          </Stack>
        )}
      </Stack>
    </Card>
  );
};
