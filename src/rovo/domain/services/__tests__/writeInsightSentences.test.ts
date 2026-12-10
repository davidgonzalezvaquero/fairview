import type { InsightSentenceInput } from '../../../../insight/domain/entities';
import type { RovoInsightsGateway } from '../../ports';
import { INSIGHT_SENTENCES_VERSION, writeInsightSentences } from '../writeInsightSentences';

const input: InsightSentenceInput = {
  kind: 'ACROSS_REVIEWS',
  facts: {
    completion: {
      unit: 'PERCENT',
      periods: ['Q1 2026', 'Q2 2026'],
      values: [90, 100],
      change: 10,
      changeSinceFirst: 10,
      direction: 'UP',
      streak: 1,
    },
  },
};

const ANSWER = JSON.stringify({
  peerAverage: '',
  ratingsWithEvidence: '',
  completion: 'Completion went up 10 points.',
  selfPeersGap: '',
  competencies: '',
  evidence: '',
});

const gateway = (answer: () => Promise<unknown>) => {
  const write = jest.fn<Promise<unknown>, [InsightSentenceInput]>(answer);
  const rovo: RovoInsightsGateway = {
    summarizePerson: jest.fn(),
    describeContext: jest.fn(),
    detectThemes: jest.fn(),
    writeInsightSentences: write,
  };
  return { rovo, write };
};

describe('writeInsightSentences', () => {
  it('has a prompt version for the cache key', () => {
    expect(INSIGHT_SENTENCES_VERSION).toBeGreaterThanOrEqual(1);
  });

  it('gives the gateway only the kind and the facts, and returns the checked sentences', async () => {
    const { rovo, write } = gateway(async () => ANSWER);

    const result = await writeInsightSentences(
      { ...input, accountId: 'acc-1' } as InsightSentenceInput,
      { rovo },
    );

    expect(result).toEqual({ ok: true, value: { completion: 'Completion went up 10 points.' } });
    expect(write).toHaveBeenCalledTimes(1);
    expect(Object.keys(write.mock.calls[0]?.[0] ?? {}).sort()).toEqual(['accountId', 'facts', 'kind']);
  });

  it('answers an error, without the original message, when the LLM fails', async () => {
    const { rovo } = gateway(async () => {
      throw new Error('prompt leaked: acc-1');
    });

    const result = await writeInsightSentences(input, { rovo });

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(JSON.stringify(result)).not.toContain('leaked');
  });

  it('answers an error when the LLM takes too long', async () => {
    const { rovo } = gateway(() => new Promise(() => undefined));

    await expect(writeInsightSentences(input, { rovo, timeoutMs: 5 })).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
  });

  it('answers an error when the guardrail rejects the output', async () => {
    const { rovo } = gateway(async () => ANSWER.replace('10 points', '12 points'));

    await expect(writeInsightSentences(input, { rovo })).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('does not call the LLM without figures', async () => {
    const { rovo, write } = gateway(async () => ANSWER);

    await expect(
      writeInsightSentences({ kind: 'ACROSS_REVIEWS', facts: {} }, { rovo }),
    ).resolves.toMatchObject({ ok: false });
    expect(write).not.toHaveBeenCalled();
  });
});
