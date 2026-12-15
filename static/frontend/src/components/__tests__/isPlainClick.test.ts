import type { MouseEvent } from 'react';
import { isPlainClick } from '../isPlainClick';

const click = (overrides: Partial<MouseEvent> = {}): MouseEvent =>
  ({
    button: 0,
    metaKey: false,
    ctrlKey: false,
    shiftKey: false,
    altKey: false,
    ...overrides,
  }) as MouseEvent;

describe('isPlainClick', () => {
  it('accepts a primary click without modifiers', () => {
    expect(isPlainClick(click())).toBe(true);
  });

  it.each(['metaKey', 'ctrlKey', 'shiftKey', 'altKey'] as const)(
    'leaves a click with %s to the browser',
    (modifier) => {
      expect(isPlainClick(click({ [modifier]: true }))).toBe(false);
    },
  );

  it('leaves a middle click to the browser', () => {
    expect(isPlainClick(click({ button: 1 }))).toBe(false);
  });
});
