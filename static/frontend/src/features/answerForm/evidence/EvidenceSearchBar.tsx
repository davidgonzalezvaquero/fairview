import { IconButton } from '@atlaskit/button/new';
import CrossModule from '@atlaskit/icon/core/cross';
import TextField from '@atlaskit/textfield/text-field';
import type { ReactElement } from 'react';
import { atlaskitIcon } from '../../../components/atlaskitIcon';

const CrossIcon = atlaskitIcon(CrossModule);

export interface EvidenceSearchBarProps {
  readonly value: string;
  readonly placeholder: string;
  readonly isDisabled: boolean;
  readonly onChange: (value: string) => void;
}

/** The accessible name is the placeholder text; the ✕ clears the text and keeps the focus here. */
export const EvidenceSearchBar = (props: EvidenceSearchBarProps): ReactElement => (
  <TextField
    name="evidence-search"
    type="text"
    value={props.value}
    placeholder={props.placeholder}
    aria-label={props.placeholder}
    isDisabled={props.isDisabled}
    maxLength={100}
    autoComplete="off"
    onChange={(event) => props.onChange(event.currentTarget.value)}
    elemAfterInput={
      props.value === '' ? undefined : (
        <IconButton
          appearance="subtle"
          spacing="compact"
          label="Clear search"
          icon={CrossIcon}
          onClick={() => props.onChange('')}
        />
      )
    }
  />
);
