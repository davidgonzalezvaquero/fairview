import Button from '@atlaskit/button/new';
import { cssMap } from '@atlaskit/css';
import SearchModule from '@atlaskit/icon/core/search';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import Spinner from '@atlaskit/spinner/spinner';
import TextField from '@atlaskit/textfield/text-field';
import { token } from '@atlaskit/tokens';
import type { TeamView } from '@shared/types';
import { useState, type ReactElement } from 'react';
import { atlaskitIcon } from '../../../components/atlaskitIcon';
import { AppEmptyState } from '../../../components/AppEmptyState';
import { TeamCard } from '../../../components/TeamCard';

const SearchIcon = atlaskitIcon(SearchModule);

const styles = cssMap({
  searchIcon: { paddingInlineEnd: token('space.100') },
  grid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))',
    gap: token('space.150'),
  },
});

export interface PeopleStepProps {
  readonly teams: readonly TeamView[];
  readonly isLoading: boolean;
  readonly hasError: boolean;
  readonly selected: readonly string[];
  readonly onToggle: (teamId: string) => void;
}

export const PeopleStep = (props: PeopleStepProps): ReactElement | null => {
  const { teams, isLoading, hasError, selected, onToggle } = props;
  const [query, setQuery] = useState('');
  const term = query.trim().toLocaleLowerCase();
  const visible = teams
    .filter((team) => team.name.toLocaleLowerCase().includes(term))
    .sort((a, b) => a.name.localeCompare(b.name));
  // A Draft can hold a team that is gone: only the ones on screen are counted and cleared.
  const chosen = teams.filter((team) => selected.includes(team.id));

  if (isLoading) return <Spinner label="Loading teams" />;
  // With an error the wizard already shows the message and `Try again`.
  if (teams.length === 0) return hasError ? null : <Text>No teams available</Text>;

  return (
    <Stack space="space.150">
      <Text weight="bold">Teams to review</Text>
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
      <Inline spread="space-between" alignBlock="center">
        <Box role="status">
          <Text color="color.text.subtle">
            {chosen.length === 1 ? '1 team selected' : `${chosen.length} teams selected`}
          </Text>
        </Box>
        {chosen.length > 0 && (
          <Button
            appearance="subtle"
            spacing="compact"
            onClick={() => chosen.forEach((team) => onToggle(team.id))}
          >
            Clear selection
          </Button>
        )}
      </Inline>
      {visible.length === 0 && (
        <AppEmptyState
          variant="search"
          title="No teams matched"
          description="Check the spelling or try another team name."
        />
      )}
      <Box xcss={styles.grid}>
        {visible.map((team) => (
          <TeamCard
            key={team.id}
            team={team}
            isSelected={selected.includes(team.id)}
            onToggle={onToggle}
          />
        ))}
      </Box>
    </Stack>
  );
};
