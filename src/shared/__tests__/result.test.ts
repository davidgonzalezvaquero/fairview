import { err, ok } from '../result';

describe('result helpers', () => {
  it('wraps a successful value', () => {
    expect(ok(42)).toEqual({ ok: true, value: 42 });
  });

  it('wraps an error with a code and message', () => {
    expect(err('VALIDATION_ERROR', 'bad input')).toEqual({
      ok: false,
      error: { code: 'VALIDATION_ERROR', message: 'bad input' },
    });
  });
});
