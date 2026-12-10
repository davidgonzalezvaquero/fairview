import type { ThemeMaterial } from '../../../../insight/domain/ports';
import type { ThemeDetectionInput } from '../../entities';
import type { RovoInsightsGateway } from '../../ports';
import { detectThemes } from '../detectThemes';

const material: ThemeMaterial = {
  comments: [
    { ref: 'c1', competency: 'Delivery', text: 'Marta misses deadlines' },
    { ref: 'c2', competency: 'Delivery', text: '   ' },
  ],
  redactedNames: ['Marta Ruiz'],
};

const theme = { title: 'Missed deadlines', tone: 'CONCERN', refs: ['c1'] };

const gateway = (answer: () => Promise<unknown>) => {
  const detect = jest.fn<Promise<unknown>, [ThemeDetectionInput]>(answer);
  const rovo: RovoInsightsGateway = {
    summarizePerson: jest.fn(),
    describeContext: jest.fn(),
    detectThemes: detect,
    writeInsightSentences: jest.fn(),
  };
  return { rovo, detect };
};

describe('detectThemes', () => {
  it('sends redacted comments and returns the validated themes', async () => {
    const { rovo, detect } = gateway(async () => ({ themes: [theme] }));

    await expect(detectThemes(material, { rovo })).resolves.toEqual({ ok: true, value: [theme] });
    expect(detect).toHaveBeenCalledWith({
      comments: [{ ref: 'c1', competency: 'Delivery', comment: '[name] misses deadlines' }],
      maxThemes: 4,
    });
  });

  it('sends at most 200 comments and rejects references that were not sent', async () => {
    const comments = Array.from({ length: 201 }, (_, index) => ({
      ref: `c${index + 1}`,
      competency: 'Delivery',
      text: 'Late',
    }));
    const { rovo, detect } = gateway(async () => ({ themes: [{ ...theme, refs: ['c201'] }] }));

    const result = await detectThemes({ ...material, comments }, { rovo });

    expect(detect.mock.calls[0]?.[0].comments).toHaveLength(200);
    expect(result.ok).toBe(false);
  });

  it('returns no themes without calling the LLM when there are no comments', async () => {
    const { rovo, detect } = gateway(async () => ({ themes: [theme] }));

    await expect(detectThemes({ ...material, comments: [] }, { rovo })).resolves.toEqual({
      ok: true,
      value: [],
    });
    expect(detect).not.toHaveBeenCalled();
  });

  it('never calls the LLM without names to redact', async () => {
    const { rovo, detect } = gateway(async () => ({ themes: [theme] }));

    const result = await detectThemes({ ...material, redactedNames: [] }, { rovo });

    expect(result.ok).toBe(false);
    expect(detect).not.toHaveBeenCalled();
  });

  it.each<[string, () => Promise<unknown>, number | undefined]>([
    ['is down', () => Promise.reject(new Error('down')), undefined],
    ['is too slow', () => new Promise<unknown>(() => undefined), 5],
  ])('fails when the LLM %s', async (_case, answer, timeoutMs) => {
    const result = await detectThemes(material, { rovo: gateway(answer).rovo, timeoutMs });

    expect(result.ok).toBe(false);
  });
});
