import Button from '@atlaskit/button/default/button';
import { Inline } from '@atlaskit/primitives/compiled/inline';
import { Text } from '@atlaskit/primitives/compiled/text';
import { useEffect, useRef, type ReactElement } from 'react';
import type { PagerView } from '../hooks/usePersonPosition';

export interface PersonPagerProps {
  readonly pager: PagerView;
  readonly onShowPerson: (personKey: string) => void;
}

// Text glyphs as in wireframe 05: `@atlaskit/icon/core/*` is CommonJS only and breaks under Vite.
export const PersonPager = ({ pager, onShowPerson }: PersonPagerProps): ReactElement => {
  const { previousKey, nextKey, position } = pager;
  const previousRef = useRef<HTMLButtonElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);
  const pressed = useRef<'previous' | 'next'>();

  // At either end the pressed arrow is disabled: hand its focus to the other one.
  useEffect(() => {
    if (pressed.current === 'previous' && previousKey === undefined) nextRef.current?.focus();
    if (pressed.current === 'next' && nextKey === undefined) previousRef.current?.focus();
    pressed.current = undefined;
  }, [position, previousKey, nextKey]);

  const show = (direction: 'previous' | 'next', personKey: string | undefined): void => {
    if (!personKey) return;
    pressed.current = direction;
    onShowPerson(personKey);
  };

  return (
    <Inline space="space.100" alignBlock="center">
      <Button
        ref={previousRef}
        aria-label="Previous person"
        isDisabled={previousKey === undefined}
        onClick={() => show('previous', previousKey)}
      >
        ‹
      </Button>
      <Text size="small" color="color.text.subtle">
        {pager.position} of {pager.total}
      </Text>
      <Button
        ref={nextRef}
        aria-label="Next person"
        isDisabled={nextKey === undefined}
        onClick={() => show('next', nextKey)}
      >
        ›
      </Button>
    </Inline>
  );
};
