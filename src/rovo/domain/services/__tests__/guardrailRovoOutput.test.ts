import { guardrailRovoOutput } from '../guardrailRovoOutput';

const allowed = ['e1', 'e2', 'e3'];

describe('guardrailRovoOutput', () => {
  it.each([{ refs: ['e2', 'e1'] }, '{"refs":["e2","e1"]}'])('accepts %p in order', (raw) => {
    expect(guardrailRovoOutput(raw, allowed, 2)).toEqual({ ok: true, value: ['e2', 'e1'] });
  });

  it.each([
    undefined,
    null,
    'not json',
    '```json\n{"refs":["e1"]}\n```',
    ['e1'],
    {},
    { refs: 'e1' },
    { refs: [] },
    { refs: [1] },
    { refs: ['e9'] },
    { refs: ['e1', 'e1'] },
    { refs: ['e1', 'e2', 'e3'] },
    { refs: ['e1'], rating: 5 },
    { ranking: ['e1'] },
  ])('rejects %p', (raw) => {
    expect(guardrailRovoOutput(raw, allowed, 2).ok).toBe(false);
  });
});
