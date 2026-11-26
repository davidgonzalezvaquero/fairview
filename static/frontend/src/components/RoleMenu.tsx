import Button from '@atlaskit/button/default/button';
import { Stack } from '@atlaskit/primitives/compiled/stack';
import { Text } from '@atlaskit/primitives/compiled/text';
import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';

export interface RoleMenuProps {
  readonly menu: readonly MenuKey[];
  readonly selected: MenuKey | undefined;
  readonly onSelect: (key: MenuKey) => void;
}

export const RoleMenu = ({ menu, selected, onSelect }: RoleMenuProps): ReactElement => (
  <nav aria-label="Fairview">
    <Stack space="space.100">
      {menu.includes('insights') && (
        <Button
          appearance="subtle"
          isSelected={selected === 'insights'}
          shouldFitContainer
          onClick={() => onSelect('insights')}
        >
          Insights
        </Button>
      )}
      {menu.includes('reviews') && (
        <Button
          appearance="subtle"
          isSelected={selected === 'reviews'}
          shouldFitContainer
          onClick={() => onSelect('reviews')}
        >
          Reviews
        </Button>
      )}
      {menu.includes('myReviews') && (
        <>
          <Text>Me</Text>
          <Button
            appearance="subtle"
            isSelected={selected === 'myReviews'}
            shouldFitContainer
            onClick={() => onSelect('myReviews')}
          >
            My reviews
          </Button>
        </>
      )}
    </Stack>
  </nav>
);
