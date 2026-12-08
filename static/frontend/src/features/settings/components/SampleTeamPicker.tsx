import { cssMap } from '@atlaskit/css';
import SearchModule from '@atlaskit/icon/core/search';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import TextField from '@atlaskit/textfield/text-field';
import { token } from '@atlaskit/tokens';
import type { TeamView } from '@shared/types';
import { useState, type ReactElement } from 'react';
import { TeamCard } from '../../../components/TeamCard';
import { atlaskitIcon } from '../../reviewWizard/components/atlaskitIcon';

const SearchIcon = atlaskitIcon(SearchModule);

const styles = cssMap({
  searchIcon: { paddingInlineEnd: token('space.100') },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: token('space.100'),
    maxHeight: '400px',
    overflowY: 'auto',
    padding: token('space.025'),
  },
});

export interface SampleTeamPickerProps {
  readonly teams: readonly TeamView[];
  readonly selectedIds: readonly string[];
  /** Most teams that can be selected; when reached, the other cards are disabled. */
  readonly maxTeams: number;
  readonly onToggle: (teamId: string) => void;
}

/** Same search and card grid as the wizard's People step, with a multiple selection. */
export const SampleTeamPicker = ({
  teams,
  selectedIds,
  maxTeams,
  onToggle,
}: SampleTeamPickerProps): ReactElement => {
  const [query, setQuery] = useState('');
  const term = query.trim().toLocaleLowerCase();
  const visible = teams
    .filter((team) => team.name.toLocaleLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <Stack space="space.100">
      <TextField
        aria-label="Search teams"
        placeholder="Search teams"
        value={query}
        onChange={(event) => setQuery(event.currentTarget.value)}
        elemAfterInput={
          <Box as="span" xcss={styles.searchIcon}>
            <SearchIcon label="" />
          </Box>
        }
      />
      {visible.length === 0 && <Text>No teams match your search</Text>}
      <Box xcss={styles.grid}>
        {visible.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            isSelected={selectedIds.includes(team.id)}
            isDisabled={selectedIds.length >= maxTeams && !selectedIds.includes(team.id)}
            onToggle={onToggle}
          />
        ))}
      </Box>
    </Stack>
  );
};
