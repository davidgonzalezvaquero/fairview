import Avatar from '@atlaskit/avatar';
import { cssMap, cx } from '@atlaskit/css';
import CheckCircleModule from '@atlaskit/icon/core/check-circle';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Pressable } from '@atlaskit/primitives/compiled/pressable';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { TeamView } from '@shared/types';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../features/reviewWizard/components/atlaskitIcon';

const CheckCircleIcon = atlaskitIcon(CheckCircleModule);

const styles = cssMap({
  // A button stretched by its grid row centres its content: a column keeps it at the top.
  card: {
    display: 'flex',
    flexDirection: 'column',
    alignItems: 'stretch',
    justifyContent: 'flex-start',
    textAlign: 'start',
    padding: token('space.150'),
    borderRadius: token('radius.large'),
    borderWidth: token('border.width'),
    borderStyle: 'solid',
    borderColor: token('color.border'),
    backgroundColor: token('elevation.surface'),
    '&:hover': { backgroundColor: token('elevation.surface.hovered') },
  },
  selected: {
    borderColor: token('color.border.selected'),
    backgroundColor: token('color.background.selected'),
    '&:hover': { backgroundColor: token('color.background.selected.hovered') },
  },
  disabled: {
    opacity: token('opacity.disabled'),
    cursor: 'not-allowed',
    '&:hover': { backgroundColor: token('elevation.surface.hovered') },
  },
});

export interface TeamCardProps {
  readonly team: TeamView;
  readonly isSelected: boolean;
  /** Not selectable (for example, the selection limit is reached). */
  readonly isDisabled?: boolean;
  readonly onToggle: (teamId: string) => void;
}

/**
 * Laid out like the Atlassian Teams directory: picture, name, description and size.
 * The card is the toggle.
 */
export const TeamCard = ({
  team,
  isSelected,
  isDisabled = false,
  onToggle,
}: TeamCardProps): ReactElement => (
  <Pressable
    aria-pressed={isSelected}
    isDisabled={isDisabled}
    xcss={cx(styles.card, isSelected && styles.selected, isDisabled && styles.disabled)}
    onClick={() => onToggle(team.id)}
  >
    <Stack space="space.100">
      <Inline spread="space-between" alignBlock="start">
        <Avatar appearance="square" size="medium" src={team.avatarUrl} />
        {/* The mark keeps the selection visible without relying on colour alone. */}
        {isSelected && <CheckCircleIcon label="" color={token('color.icon.selected')} />}
      </Inline>
      <Stack space="space.050">
        <Text weight="bold">{team.name}</Text>
        {team.description && <Text maxLines={2}>{team.description}</Text>}
        <Text size="small" color="color.text.subtle">
          {team.memberCount === 1 ? '1 person' : `${team.memberCount} people`}
        </Text>
      </Stack>
    </Stack>
  </Pressable>
);
