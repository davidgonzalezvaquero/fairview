import { unwrapResponse } from '../unwrapResponse';

describe('unwrapResponse', () => {
  it('returns the body of a wrapped response', () => {
    expect(unwrapResponse({ body: { ok: true }, metadata: {} } as never)).toEqual({ ok: true });
  });

  it('returns a plain object as it is', () => {
    const value = { ok: true };
    expect(unwrapResponse(value)).toBe(value);
  });

  it('returns a falsy body as it is', () => {
    expect(unwrapResponse({ body: null })).toBeNull();
    expect(unwrapResponse({ body: 0 })).toBe(0);
  });

  it.each([[null], [undefined], [0], [''], ['text'], [7], [false]])(
    'returns the non-object %p unchanged',
    (value) => {
      expect(unwrapResponse(value)).toBe(value);
    },
  );

  it('returns an array unchanged', () => {
    const list = [1, 2];
    expect(unwrapResponse(list)).toBe(list);
  });
});
