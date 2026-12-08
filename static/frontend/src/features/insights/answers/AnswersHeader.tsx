import Heading from '@atlaskit/heading/heading';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { PersonAnswersView } from '@shared/types';
import type { ReactElement, ReactNode } from 'react';
import { PersonAvatar } from '../../../components/PersonAvatar';
import { SampleLabel } from '../../../components/SampleLabel';

export interface AnswersHeaderProps {
  /** Absent while loading: the way back stays mounted and keeps focus. */
  readonly person?: PersonAnswersView;
  readonly action: ReactNode;
}

const subtitle = (person: PersonAnswersView): string => {
  const peers = `${person.peersSubmitted} ${person.peersSubmitted === 1 ? 'peer' : 'peers'}`;
  const reviews = person.selfSubmitted ? `self-review + ${peers}` : peers;
  return person.teamName ? `${person.teamName} · ${reviews}` : reviews;
};

export const AnswersHeader = ({ person, action }: AnswersHeaderProps): ReactElement => (
  <Inline space="space.200" spread="space-between" alignBlock="center" shouldWrap>
    <Inline space="space.150" alignBlock="center">
      {person && <PersonAvatar name={person.displayName} />}
      {person && (
        <Stack>
          <Inline space="space.100" alignBlock="center">
            <Heading as="h1" size="large">
              {person.displayName}
            </Heading>
            {person.isSample === true && <SampleLabel />}
          </Inline>
          <Text size="small" color="color.text.subtle">
            {subtitle(person)}
          </Text>
        </Stack>
      )}
    </Inline>
    {action}
  </Inline>
);
