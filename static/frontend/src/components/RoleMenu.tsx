import { cssMap } from '@atlaskit/css';
import { Box } from '@atlaskit/primitives/compiled/box';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { ButtonItem, NavigationContent, Section, SideNavigation } from '@atlaskit/side-navigation';
import { token } from '@atlaskit/tokens';
import type { MenuKey } from '@shared/types';
import type { ReactElement } from 'react';

const styles = cssMap({
  logo: {
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    width: '32px',
    height: '32px',
    borderRadius: token('radius.small'),
    backgroundColor: token('color.background.brand.bold'),
    color: token('color.text.inverse'),
    fontWeight: token('font.weight.bold'),
  },
});

export interface RoleMenuProps {
  readonly menu: readonly MenuKey[];
  readonly selected: MenuKey | undefined;
  readonly onSelect: (key: MenuKey) => void;
}

/** Sidebar from the wireframes: brand, Insights / Reviews, then the "Me" group. */
export const RoleMenu = ({ menu, selected, onSelect }: RoleMenuProps): ReactElement => {
  const item = (key: MenuKey, label: string): ReactElement | null =>
    menu.includes(key) ? (
      <ButtonItem isSelected={selected === key} onClick={() => onSelect(key)}>
        {label}
      </ButtonItem>
    ) : null;

  return (
    <SideNavigation label="Fairview">
      <NavigationContent>
        <Box padding="space.100">
          <Inline space="space.100" alignBlock="center">
            <Box xcss={styles.logo} aria-hidden="true">
              F
            </Box>
            <Text weight="bold">Fairview</Text>
          </Inline>
        </Box>
        <Section>
          {item('insights', 'Insights')}
          {item('reviews', 'Reviews')}
        </Section>
        {menu.includes('myReviews') && (
          <Section title="Me">{item('myReviews', 'My reviews')}</Section>
        )}
      </NavigationContent>
    </SideNavigation>
  );
};
