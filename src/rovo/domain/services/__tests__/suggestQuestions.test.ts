import type { SuggestQuestionsRequest } from '../../../../shared/types';
import type { RovoAuthoringGateway } from '../../ports';
import { suggestQuestions } from '../suggestQuestions';

const item = (
  title: string,
  competency = 'Delivery',
  helpText = 'Think of the period.',
): Record<string, string> => ({
  title,
  helpText,
  competency,
});
const reply = (...items: unknown[]): string => JSON.stringify({ questions: items });

const request = (overrides: Partial<SuggestQuestionsRequest> = {}): SuggestQuestionsRequest => ({
  brief: 'On-call ownership',
  count: 5,
  ...overrides,
});

const run = (
  raw: unknown | (() => Promise<unknown>),
  req: SuggestQuestionsRequest = request(),
  existing: readonly string[] = ['Delivery', 'Collaboration'],
  timeoutMs?: number,
): Promise<{
  result: Awaited<ReturnType<typeof suggestQuestions>>;
  suggest: jest.Mock;
  listCompetencies: jest.Mock;
}> => {
  const suggest = jest.fn(
    typeof raw === 'function' ? (raw as () => Promise<unknown>) : async () => raw,
  );
  const rovo: RovoAuthoringGateway = { suggestQuestions: suggest };
  const listCompetencies = jest.fn(async () => existing);
  return suggestQuestions(req, { rovo, listCompetencies, timeoutMs }).then((result) => ({
    result,
    suggest,
    listCompetencies,
  }));
};

describe('suggestQuestions validation', () => {
  const long = (n: number): string => 'x'.repeat(n);
  it.each([
    ['empty brief', request({ brief: '   ' })],
    ['brief over 1500', request({ brief: long(1501) })],
    ['6 changes', request({ changes: ['a', 'b', 'c', 'd', 'e', 'f'] })],
    ['empty change', request({ changes: [' '] })],
    ['change over 300', request({ changes: [long(301)] })],
    ['31 keep', request({ keep: Array.from({ length: 31 }, (_, i) => `t${i}`) })],
    ['keep over 500', request({ keep: [long(501)] })],
    ['count 7', request({ count: 7 as 5 })],
    ['non-string change', request({ changes: [1 as unknown as string] })],
  ])('rejects %s without calling the LLM', async (_name, req) => {
    const { result, suggest, listCompetencies } = await run(reply(item('Q')), req);
    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(suggest).not.toHaveBeenCalled();
    expect(listCompetencies).not.toHaveBeenCalled();
  });

  it('accepts the limits', async () => {
    const { result } = await run(
      reply(item('Q')),
      request({
        brief: long(1500),
        changes: Array.from({ length: 5 }, () => long(300)),
        keep: Array.from({ length: 30 }, () => long(500)),
        count: 10,
      }),
    );
    expect(result.ok).toBe(true);
  });
});

describe('suggestQuestions', () => {
  it('sends only the contract fields, trimmed', async () => {
    const { suggest } = await run(
      reply(item('Q1')),
      request({ brief: '  brief  ', changes: [' more '], keep: ['Kept'] }),
    );
    expect(suggest).toHaveBeenCalledWith({
      brief: 'brief',
      changes: ['more'],
      keep: ['Kept'],
      existingCompetencies: ['Delivery', 'Collaboration'],
      count: 5,
    });
  });

  it('returns the suggestions and marks new and existing competencies', async () => {
    const { result } = await run(
      reply(item('Q1', '  delivery '), item('Q2', 'On   Call'), item('Q3', 'COLLABORATION')),
    );
    expect(result).toEqual({
      ok: true,
      value: [
        {
          title: 'Q1',
          helpText: 'Think of the period.',
          competency: 'Delivery',
          isNewCompetency: false,
        },
        {
          title: 'Q2',
          helpText: 'Think of the period.',
          competency: 'On Call',
          isNewCompetency: true,
        },
        {
          title: 'Q3',
          helpText: 'Think of the period.',
          competency: 'Collaboration',
          isNewCompetency: false,
        },
      ],
    });
  });

  it('allows an empty helpText', async () => {
    const { result } = await run(reply(item('Q1', 'Delivery', '')));
    expect(result.ok).toBe(true);
  });

  it('drops titles already kept and repeated ones', async () => {
    const { result } = await run(
      reply(
        item('Keeps focus.'),
        item('Owns the  outcome?'),
        item('owns the outcome'),
        item('Fresh'),
      ),
      request({ keep: ['  keeps FOCUS'] }),
    );
    expect(result).toMatchObject({
      ok: true,
      value: [{ title: 'Owns the  outcome?' }, { title: 'Fresh' }],
    });
  });

  it.each([
    'Give a rating to the work',
    'What score would you give?',
    'Who is better than the rest?',
    'Is the work worse than before?',
    'Compared to peers, how is it?',
    'Where do they rank?',
    'See https://example.com',
    'See www.example.com',
  ])('drops "%s"', async (title) => {
    const { result } = await run(reply(item(title), item('Clean')));
    expect(result).toMatchObject({ ok: true, value: [{ title: 'Clean' }] });
  });

  it('drops items with wrong shape or lengths', async () => {
    const { result } = await run(
      reply(
        item('x'.repeat(201)),
        item('Q', 'Delivery', 'y'.repeat(401)),
        item('Q', 'c'.repeat(41)),
        item('   '),
        item('Q', '  '),
        { title: 'Q', helpText: 1, competency: 'Delivery' },
        'nope',
        item('Good'),
      ),
    );
    expect(result).toMatchObject({ ok: true, value: [{ title: 'Good' }] });
  });

  it('keeps a help text a little over the 200 the prompt asks for', async () => {
    const { result } = await run(reply(item('Q', 'Delivery', 'y'.repeat(260))));
    expect(result.ok && result.value).toHaveLength(1);
  });

  it('caps at count', async () => {
    const items = Array.from({ length: 8 }, (_, i) => item(`Question ${i}`));
    const { result } = await run(reply(...items), request({ count: 5 }));
    expect(result.ok && result.value).toHaveLength(5);
  });

  it('returns fewer than count when that is what is left', async () => {
    const { result } = await run(reply(item('A'), item('B')), request({ count: 10 }));
    expect(result.ok && result.value).toHaveLength(2);
  });

  it.each([
    ['invalid JSON', 'not json'],
    ['not an object', '[]'],
    ['no questions', '{"other":[]}'],
    ['empty list', reply()],
    ['all dropped', reply(item('Rank them'))],
  ])('fails on %s', async (_name, raw) => {
    const { result } = await run(raw);
    expect(result).toEqual({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: expect.stringContaining('Rovo unavailable') },
    });
  });

  it('fails without leaking the error when the gateway throws', async () => {
    const { result } = await run(async () => {
      throw new Error('prompt text secret');
    });
    expect(result).toEqual({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: expect.stringContaining('Rovo unavailable') },
    });
  });

  it('fails on timeout', async () => {
    const { result } = await run(() => new Promise(() => undefined), request(), [], 10);
    expect(result).toMatchObject({
      ok: false,
      error: { message: expect.stringContaining('Rovo unavailable') },
    });
  });
});
