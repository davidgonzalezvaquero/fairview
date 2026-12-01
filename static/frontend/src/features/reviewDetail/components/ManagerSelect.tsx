import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import AsyncSelect from '@atlaskit/select/async-select';
import type { ReactElement } from 'react';

const styles = cssMap({
  // The table cell shrinks to its content: the select needs room to show a name.
  field: { minWidth: '14rem' },
});

interface ManagerOption {
  readonly label: string;
  /** The candidate's accountId: it lives only between the search and `setManager`. */
  readonly value: string;
}

export interface ManagerSelectProps {
  readonly inputId: string;
  /** The manager saved so far. */
  readonly managerName?: string;
  readonly isDisabled: boolean;
  /** Candidates for the typed text; empty when the search fails. */
  readonly searchUsers: (query: string) => Promise<readonly ManagerOption[]>;
  /** `null` removes the manager. */
  readonly onChange: (managerAccountId: string | null) => void;
}

/** Draft only: the HR admin picks the manager of a person (D-04). */
export const ManagerSelect = ({
  inputId,
  managerName,
  isDisabled,
  searchUsers,
  onChange,
}: ManagerSelectProps): ReactElement => (
  <Box xcss={styles.field}>
    <AsyncSelect<ManagerOption>
      inputId={inputId}
      aria-label="Select a manager"
      placeholder="Select a manager"
      isClearable
      isDisabled={isDisabled}
      cacheOptions
      loadOptions={(query) => searchUsers(query).then((options) => [...options])}
      value={managerName ? { label: managerName, value: '' } : null}
      onChange={(option) => onChange(option ? option.value : null)}
    />
  </Box>
);
