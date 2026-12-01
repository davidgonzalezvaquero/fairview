import Checkbox from '@atlaskit/checkbox/checkbox';
import { cssMap, cx } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import { token } from '@atlaskit/tokens';
import type { TeamView } from '@shared/types';
import type { ReactElement } from 'react';

// `grid` stretches the checkbox <label> over the card, so clicking anywhere on it toggles it.
const styles = cssMap({
  card: {
    display: 'grid',
    padding: token('space.050'),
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
  // A block, or the inline span leaves an empty line above the name and the checkbox sits higher.
  content: {
    display: 'block',
    paddingInline: token('space.075'),
    paddingBlockEnd: token('space.075'),
  },
});

export interface TeamCardProps {
  readonly team: TeamView;
  readonly isSelected: boolean;
  readonly onToggle: (teamId: string) => void;
}

export const TeamCard = ({ team, isSelected, onToggle }: TeamCardProps): ReactElement => (
  <Box xcss={cx(styles.card, isSelected && styles.selected)}>
    <Checkbox
      name="teams"
      value={team.id}
      isChecked={isSelected}
      onChange={() => onToggle(team.id)}
      label={
        <Box as="span" xcss={styles.content}>
          <Stack as="span" space="space.050">
            <Text weight="medium">{team.name}</Text>
            <Text size="small" color="color.text.subtle">
              {team.memberCount === 1 ? '1 person' : `${team.memberCount} people`}
            </Text>
          </Stack>
        </Box>
      }
    />
  </Box>
);
