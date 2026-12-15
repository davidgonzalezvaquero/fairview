import { IconButton } from '@atlaskit/button/new';
import { cssMap } from '@atlaskit/css';
import AttachmentModule from '@atlaskit/icon/core/attachment';
import CalendarModule from '@atlaskit/icon/core/calendar';
import InformationCircleModule from '@atlaskit/icon/core/information-circle';
import LockModule from '@atlaskit/icon/core/lock-locked';
import PeopleModule from '@atlaskit/icon/core/people-group';
import { Popup } from '@atlaskit/popup/popup';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import { useState, type ReactElement } from 'react';
import { atlaskitIcon } from '../../../components/atlaskitIcon';
import type { RuleTopicText } from './reviewRulesTopics';

const InformationCircleIcon = atlaskitIcon(InformationCircleModule);

// Accent colours follow the brand where it has a meaning: teal for peers, violet for Rovo.
const TOPIC_ICONS = {
  people: { Icon: atlaskitIcon(PeopleModule), color: token('color.icon.accent.blue') },
  lock: { Icon: atlaskitIcon(LockModule), color: token('color.icon.accent.teal') },
  evidence: { Icon: atlaskitIcon(AttachmentModule), color: token('color.icon.accent.purple') },
  // Amber is reserved for the person and the self-review, so dates stay neutral.
  calendar: { Icon: atlaskitIcon(CalendarModule), color: token('color.icon.accent.gray') },
};

const styles = cssMap({
  content: {
    width: '320px',
    padding: token('space.200'),
  },
});

/** A topic headline with a button that opens a popup with its rules. */
export const RuleTopic = ({ title, icon, rules }: RuleTopicText): ReactElement => {
  const [isOpen, setIsOpen] = useState(false);
  const { Icon, color } = TOPIC_ICONS[icon];

  return (
    <Inline space="space.100" alignBlock="center" spread="space-between">
      <Inline space="space.100" alignBlock="center">
        <Icon label="" color={color} />
        <Text>{title}</Text>
      </Inline>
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
          <IconButton
            {...triggerProps}
            appearance="subtle"
            spacing="compact"
            icon={InformationCircleIcon}
            label={`About ${title}`}
            isSelected={isOpen}
            onClick={() => setIsOpen((current) => !current)}
          />
        )}
      />
    </Inline>
  );
};
