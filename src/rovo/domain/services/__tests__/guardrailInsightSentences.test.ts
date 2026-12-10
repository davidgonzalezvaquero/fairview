import type {
  AcrossReviewsFacts,
  InsightSentenceInput,
  ReviewCompetencyFacts,
  TrendSeriesFact,
} from '../../../../insight/domain/entities';
import { guardrailInsightSentences } from '../guardrailInsightSentences';

const series = (values: readonly number[], unit: TrendSeriesFact['unit']): TrendSeriesFact => ({
  unit,
  periods: ['Q1 2026', 'Q2 2026', 'Q3 2026'],
  values,
  change: 0.4,
  changeSinceFirst: 1.1,
  direction: 'UP',
  streak: 2,
});

const facts: AcrossReviewsFacts = {
  peerAverage: series([3, 3.5, 4], 'RATING'),
  ratingsWithEvidence: series([60, 70, 81], 'PERCENT'),
  completion: series([90, 95, 100], 'PERCENT'),
  selfPeersGap: { ...series([1, 0.6, 0.2], 'GAP'), closing: true },
  competencies: { total: 4, up: 2, flat: 1, down: ['Ownership'] },
};
const across: InsightSentenceInput = { kind: 'ACROSS_REVIEWS', facts };

const reply = (overrides: Readonly<Record<string, string>> = {}): string =>
  JSON.stringify({
    peerAverage: 'Peer ratings have gone up since Q1 2026, now at 4.',
    ratingsWithEvidence: 'Ratings with evidence rose to 81% in Q3 2026.',
    completion: 'Completion reached 100%.',
    selfPeersGap: 'Self-reviews and peer ratings are getting closer.',
    competencies: 'Ownership is the only competency that went down.',
    evidence: 'Evidence share rose to 81% by Q3 2026.',
    ...overrides,
  });

const accepted = (raw: unknown, input: InsightSentenceInput = across) =>
  guardrailInsightSentences(raw, input);

const rejects = (raw: unknown, input: InsightSentenceInput = across): void => {
  expect(accepted(raw, input)).toEqual({
    ok: false,
    error: expect.objectContaining({ code: 'VALIDATION_ERROR' }),
  });
};

describe('guardrailInsightSentences', () => {
  it('accepts plain sentences that use only the given figures, and the word rating', () => {
    const result = accepted(reply({ evidence: 'Evidence share held at 70% in Q2 2026.' }));

    expect(result).toMatchObject({
      ok: true,
      value: {
        peerAverage: 'Peer ratings have gone up since Q1 2026, now at 4.',
        completion: 'Completion reached 100%.',
      },
    });
  });

  it('accepts a signed number and a number written as a word that the figures support', () => {
    expect(accepted(reply({ peerAverage: 'Peer ratings are up -0.4 and two reviews in a row.' })))
      .toMatchObject({ ok: true });
  });

  it('accepts an object as well as a JSON string', () => {
    expect(accepted(JSON.parse(reply()) as unknown)).toMatchObject({ ok: true });
  });

  it('asks for an empty text on the keys without figures, and drops it', () => {
    const partial: InsightSentenceInput = {
      kind: 'ACROSS_REVIEWS',
      facts: { completion: facts.completion },
    };
    const raw = JSON.stringify({
      peerAverage: '',
      ratingsWithEvidence: '',
      completion: 'Completion reached 100%.',
      selfPeersGap: '',
      competencies: '',
      evidence: '',
    });

    expect(accepted(raw, partial)).toEqual({
      ok: true,
      value: { completion: 'Completion reached 100%.' },
    });
    rejects(raw.replace('"peerAverage":""', '"peerAverage":"Up."'), partial);
  });

  it('accepts the sentence of a review', () => {
    const review: ReviewCompetencyFacts = {
      competencies: [
        { name: 'Ownership', self: 4.5, peers: 3.4, gap: 1.1 },
        { name: 'Collaboration', self: 4, peers: 4, gap: 0 },
      ],
      biggestGap: 'Ownership',
      closestGap: 'Collaboration',
    };
    const input: InsightSentenceInput = { kind: 'REVIEW', facts: review };

    expect(
      accepted('{"competencies":"Biggest gap in Ownership (1.1 points). Closest in Collaboration."}', input),
    ).toMatchObject({ ok: true });
    rejects('{"competencies":"Biggest gap in Ownership (1.2 points)."}', input);
    rejects('{"competencies":"Gap.","extra":"x"}', input);
  });

  it.each([
    ['not JSON', 'nope'],
    ['a code fence', '```json\n{}\n```'],
    ['an array', '[]'],
    ['null', 'null'],
    ['a number', 3],
  ])('rejects %s', (_name, raw) => {
    rejects(raw);
  });

  it('rejects a missing key, an extra key and a value that is not a string', () => {
    const missing = JSON.parse(reply()) as Record<string, string>;
    delete missing.evidence;
    rejects(JSON.stringify(missing));
    rejects(reply().replace('}', ',"extra":"x"}'));
    rejects(JSON.stringify({ ...(JSON.parse(reply()) as object), completion: 100 }));
    rejects(JSON.stringify({ ...(JSON.parse(reply()) as object), completion: '' }));
  });

  it('rejects a number that is not in the figures', () => {
    rejects(reply({ peerAverage: 'Peer ratings rose to 4.7.' }));
    rejects(reply({ completion: 'Completion reached 99%.' }));
    // 150 % is not given: no calculating.
    rejects(reply({ ratingsWithEvidence: 'Evidence rose 150%.' }));
  });

  it('rejects a number written as a word that the figures do not support', () => {
    rejects(reply({ competencies: 'Seven competencies went up.' }));
    rejects(reply({ peerAverage: 'Peer ratings are up for ten reviews in a row.' }));
  });

  it('rejects text longer than 160 characters or than two sentences', () => {
    rejects(reply({ completion: `Completion reached 100% ${'and held '.repeat(20)}.` }));
    rejects(reply({ completion: 'Completion reached 100%. It held. It held again.' }));
    expect(accepted(reply({ completion: 'x'.repeat(161) }))).toMatchObject({ ok: false });
  });

  it.each([
    'See https://example.com for more.',
    'Peer A rated lower.',
    'Reviewer B rated lower.',
    'Ownership ranks last.',
    'The best performer is Ownership.',
    'Ownership is better than others.',
    'Ownership underperforms.',
    'Ownership is poor.',
    'Ownership is excellent.',
    'It is 4 out of 5.',
    'It is 4/5.',
    'The employee improved.',
    'She improved a lot.',
    'Ownership is weak.',
    'Completion\nreached 100%.',
  ])('rejects %p', (text) => {
    rejects(reply({ completion: text }));
  });

  it('normalizes the text to NFC', () => {
    const result = accepted(reply({ completion: 'Completion reached 100% at cafe\u0301s.' }));
    expect(result).toMatchObject({
      ok: true,
      value: { completion: 'Completion reached 100% at caf\u00e9s.' },
    });
  });
});
