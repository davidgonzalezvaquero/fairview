import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import type { SourcedEvidenceType } from '@shared/types';
import type { ReactElement } from 'react';
import { EvidenceFilterIcon } from './EvidenceFilterIcon';
import type { FilterOption } from './evidencePanelCopy';

export interface EvidenceTypeFilterProps {
  readonly options: readonly FilterOption[];
  readonly active: SourcedEvidenceType | undefined;
  readonly onChange: (type: SourcedEvidenceType | undefined) => void;
}

/** Counts come from the backend; the count is part of each button's accessible name. */
export const EvidenceTypeFilter = (props: EvidenceTypeFilterProps): ReactElement => (
  <Inline space="space.075" shouldWrap role="group" aria-label="Filter by type">
    {props.options.map((option) => (
      <Button
        key={option.type ?? 'ALL'}
        spacing="compact"
        isSelected={option.type === props.active}
        aria-pressed={option.type === props.active}
        aria-label={`${option.label}, ${option.count} ${option.count === 1 ? 'item' : 'items'}`}
        onClick={() => props.onChange(option.type)}
      >
        <Inline space="space.075" alignBlock="center">
          {option.type && <EvidenceFilterIcon type={option.type} />}
          <span>
            {option.label} {option.count}
          </span>
        </Inline>
      </Button>
    ))}
  </Inline>
);
