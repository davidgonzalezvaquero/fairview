import type { SummaryMaterial } from '../../../../insight/domain/ports';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { PersonSummaryInput } from '../../entities';
import type { RovoInsightsGateway } from '../../ports';
import { summarizePerson } from '../summarizePerson';

const material: SummaryMaterial = {
  comments: [
    { label: 'A', competency: 'Delivery', text: 'Lucía ships on time, ask García' },
    { label: 'B', competency: 'Delivery', text: 'See https://site.example/lucia' },
    { label: 'C', competency: 'Delivery', text: 'x'.repeat(600) },
  ],
  redactedNames: ['Lucia Garcia'],
  contextNotes: ['Atlas led by Lucia: possible context issue'],
};

const draft = { strengths: 'Reliable delivery', whereToGrow: 'Share earlier', context: 'Atlas' };

const gateway = (answer: () => Promise<unknown>) => {
  const summarize = jest.fn<Promise<unknown>, [PersonSummaryInput]>(answer);
  const rovo: RovoInsightsGateway = { summarizePerson: summarize, detectThemes: jest.fn() };
  return { rovo, summarize };
};

describe('summarizePerson', () => {
  it('sends only redacted comments and signals, and returns the validated draft', async () => {
    const { rovo, summarize } = gateway(async () => JSON.stringify(draft));

    await expect(summarizePerson(material, { rovo })).resolves.toEqual({ ok: true, value: draft });

    const input = summarize.mock.calls[0]?.[0];
    expect(Object.keys(input ?? {})).toEqual(['comments', 'contextNotes']);
    expect(JSON.stringify(input)).not.toMatch(/luc[ií]a|garc[ií]a|https?:/i);
    expect(input?.comments[0]).toEqual({
      label: 'A',
      competency: 'Delivery',
      comment: '[name] ships on time, ask [name]',
    });
    expect(input?.comments[2]?.comment).toHaveLength(500);
    expect(findPeerAuthorLeak(input)).toBeFalsy();
  });

  it('leaves context empty without signals', async () => {
    const { rovo } = gateway(async () => draft);

    await expect(summarizePerson({ ...material, contextNotes: [] }, { rovo })).resolves.toEqual({
      ok: true,
      value: { ...draft, context: '' },
    });
  });

  it.each([[[]], [['Lucia Garcia', ' ']]])(
    'never calls the LLM when names are %p',
    async (redactedNames: string[]) => {
      const { rovo, summarize } = gateway(async () => draft);

      const result = await summarizePerson({ ...material, redactedNames }, { rovo });

      expect(result.ok).toBe(false);
      expect(summarize).not.toHaveBeenCalled();
    },
  );

  it('never calls the LLM without comments', async () => {
    const { rovo, summarize } = gateway(async () => draft);

    const result = await summarizePerson({ ...material, comments: [] }, { rovo });

    expect(result.ok).toBe(false);
    expect(summarize).not.toHaveBeenCalled();
  });

  it.each<[string, () => Promise<unknown>, number | undefined]>([
    ['is down', () => Promise.reject(new Error('prompt text')), undefined],
    ['is too slow', () => new Promise<unknown>(() => undefined), 5],
    ['returns a name', async () => ({ ...draft, strengths: 'Lucia delivers' }), undefined],
    ['returns invalid JSON', async () => 'not json', undefined],
  ])('fails without any text when the LLM %s', async (_case, answer, timeoutMs) => {
    const result = await summarizePerson(material, { rovo: gateway(answer).rovo, timeoutMs });

    expect(result.ok).toBe(false);
    expect(JSON.stringify(result)).not.toContain('prompt text');
  });
});
