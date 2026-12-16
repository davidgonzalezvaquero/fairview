import {
  guardrailContext,
  guardrailRovoOutput,
  guardrailSummary,
  guardrailThemes,
} from '../guardrailRovoOutput';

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

const names = ['Lucía García'];
const summary = { strengths: ' Clear updates ', whereToGrow: 'Delegate more' };

describe('guardrailSummary', () => {
  it.each([summary, JSON.stringify(summary)])('accepts and trims %p', (raw) => {
    expect(guardrailSummary(raw, names)).toEqual({
      ok: true,
      value: { ...summary, strengths: 'Clear updates' },
    });
  });

  it.each([
    'not json',
    null,
    [summary],
    { strengths: 'a' },
    { ...summary, context: 'Atlas' },
    { ...summary, score: 4 },
    { ...summary, strengths: '  ' },
    { ...summary, whereToGrow: 3 },
    { ...summary, strengths: 'x'.repeat(401) },
    { ...summary, strengths: 'Delivery is 4/5' },
    { ...summary, strengths: 'Scores 4.5 out of 5' },
    { ...summary, strengths: 'Four out of five' },
    { ...summary, whereToGrow: 'Improve the rating' },
    { ...summary, whereToGrow: 'Ranked first in the team' },
    { ...summary, strengths: 'Delivery is 4/10' },
    { ...summary, strengths: 'Eight out of ten' },
    { ...summary, strengths: 'A 9 out of 10 on delivery' },
    { ...summary, strengths: 'Communicates better than others' },
    { ...summary, strengths: 'Faster than the rest of the team' },
    { ...summary, strengths: 'The best performer this quarter' },
    { ...summary, strengths: 'See https://site.example' },
    { ...summary, strengths: 'Works with lucia' },
    { ...summary, strengths: 'Peer A says delivery is solid' },
    { ...summary, whereToGrow: 'Delegate more, as peers B and C note' },
    { ...summary, strengths: 'Peer-A praises the delivery' },
    { ...summary, strengths: 'One peer (B) praises the delivery' },
    { ...summary, strengths: 'Peer "C" praises the delivery' },
    { ...summary, strengths: 'Reviewer A praises the delivery' },
  ])('rejects %p', (raw) => {
    expect(guardrailSummary(raw, names).ok).toBe(false);
  });

  it('keeps ordinary text that only mentions a peer', () => {
    const raw = { ...summary, strengths: 'Helps a peer a lot' };
    expect(guardrailSummary(raw, names).ok).toBe(true);
  });
});

describe('guardrailContext', () => {
  it('accepts a trimmed context, also empty', () => {
    expect(guardrailContext('{"context":" Atlas "}', names)).toEqual({ ok: true, value: 'Atlas' });
    expect(guardrailContext({ context: '' }, names)).toEqual({ ok: true, value: '' });
  });

  it.each([
    'not json',
    {},
    { context: 'Atlas', strengths: 'x' },
    { context: 'See https://site.example' },
    { context: 'Works with lucia' },
    { context: 'Peer A is on Atlas' },
  ])('rejects %p', (raw) => {
    expect(guardrailContext(raw, names).ok).toBe(false);
  });
});

describe('guardrailThemes', () => {
  const theme = { title: 'Late handovers', tone: 'CONCERN', refs: ['c1', 'c2'] };
  const check = (raw: unknown) => guardrailThemes(raw, ['c1', 'c2'], names);

  it('accepts known references, also shared between themes', () => {
    const other = { title: 'Helpful', tone: 'STRENGTH', refs: ['c1'] };
    expect(check(JSON.stringify({ themes: [theme, other] }))).toEqual({
      ok: true,
      value: [theme, other],
    });
    expect(check({ themes: [] })).toEqual({ ok: true, value: [] });
  });

  it.each([
    'not json',
    [theme],
    { themes: theme },
    { themes: [theme], ranking: [] },
    { themes: Array.from({ length: 5 }, () => theme) },
    { themes: [{ ...theme, mentions: 11 }] },
    { themes: [{ ...theme, tone: 'NEUTRAL' }] },
    { themes: [{ ...theme, refs: [] }] },
    { themes: [{ ...theme, refs: ['c9'] }] },
    { themes: [{ ...theme, refs: ['c1', 'c1'] }] },
    { themes: [{ ...theme, title: '' }] },
    { themes: [{ ...theme, title: 'x'.repeat(61) }] },
    { themes: [{ ...theme, title: 'García is late' }] },
    { themes: [{ ...theme, title: 'Low ratings' }] },
    { themes: [theme, { ...theme, title: 'www.example.com' }] },
  ])('rejects %p', (raw) => {
    expect(check(raw).ok).toBe(false);
  });
});

describe('rejection reasons', () => {
  const reason = (result: { ok: boolean; error?: { message: string } }): string | undefined =>
    result.ok ? undefined : result.error?.message;

  it('names the field and the problem, never the text', () => {
    const long = 'x'.repeat(401);
    expect(reason(guardrailSummary({ strengths: long, whereToGrow: 'G' }, ['Ana']))).toBe(
      'Rovo output rejected: strengths TOO_LONG',
    );
    expect(reason(guardrailSummary({ strengths: 'S', whereToGrow: 'Rated well' }, ['Ana']))).toBe(
      'Rovo output rejected: whereToGrow FORBIDDEN',
    );
    expect(reason(guardrailSummary({ strengths: 'Ana helps', whereToGrow: 'G' }, ['Ana']))).toBe(
      'Rovo output rejected: strengths NAME',
    );
    expect(reason(guardrailSummary({ strengths: 'S' }, ['Ana']))).toBe(
      'Rovo output rejected: summary SHAPE',
    );
    expect(reason(guardrailContext({ context: long }, ['Ana']))).toBe(
      'Rovo output rejected: context TOO_LONG',
    );
  });
});
