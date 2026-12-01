import { cssMap } from '@atlaskit/css';
import InformationModule from '@atlaskit/icon/core/information';
import { Popup } from '@atlaskit/popup/popup';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import { useState, type ReactElement } from 'react';
import { atlaskitIcon } from './atlaskitIcon';
import type { RuleTopicText } from './reviewRulesTopics';

const InformationIcon = atlaskitIcon(InformationModule);

const styles = cssMap({
  trigger: {
    width: '100%',
    textAlign: 'left',
    padding: token('space.075'),
    borderRadius: token('radius.small'),
    backgroundColor: token('color.background.neutral.subtle'),
    '&:hover': { backgroundColor: token('color.background.neutral.subtle.hovered') },
    '&:active': { backgroundColor: token('color.background.neutral.subtle.pressed') },
  },
  content: {
    width: '320px',
    padding: token('space.200'),
  },
});

/** A headline that opens a popup with the rules of one topic. */
export const RuleTopic = ({ title, rules }: RuleTopicText): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <Popup
      isOpen={isOpen}
      onClose={() => setIsOpen(false)}
      placement="right-start"
      role="dialog"
      label={title}
      content={() => (
        <Box xcss={styles.content}>
          <Stack space="space.100">
            <Text weight="bold">{title}</Text>
            {rules.map((rule) => (
              <Text key={rule} as="p">
                {rule}
              </Text>
            ))}
          </Stack>
        </Box>
      )}
      trigger={(triggerProps) => (
        <Pressable
          {...triggerProps}
          xcss={styles.trigger}
          onClick={() => setIsOpen((current) => !current)}
        >
          <Inline space="space.100" alignBlock="center">
            <InformationIcon label="" />
            <Text>{title}</Text>
          </Inline>
        </Pressable>
      )}
    />
  );
};
