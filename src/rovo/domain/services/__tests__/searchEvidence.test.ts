import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Assignment, Question, Review } from '../../../../shared/types';
import type { EvidenceCandidate, SourcedEvidenceType } from '../../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../../evidence/domain/ports';
import { searchEvidence } from '../searchEvidence';
import type { SuggestEvidenceDependencies } from '../suggestEvidence';

const review: Review = {
  id: 'r1',
  name: 'H2 review',
  status: 'OPEN',
  periodFrom: '2026-07-01',
  periodTo: '2026-12-31',
  windowOpens: '2026-11-01',
  windowCloses: '2026-12-15',
  teamIds: ['t1'],
  createdBy: 'hr',
};
const question: Question = {
  id: 'q1',
  reviewId: 'r1',
  order: 1,
  title: 'How does Lucía deliver?',
  competency: 'Delivery',
  scaleMin: 1,
  scaleMax: 5,
};
const peer: Assignment = {
  id: 'a1',
  reviewId: 'r1',
  revieweeId: 'acc-lucia',
  reviewerId: 'acc-me',
  type: 'PEER',
  peerLabel: 'A',
  status: 'NOT_STARTED',
};

const item = (
  type: SourcedEvidenceType,
  key: string,
  title: string,
  extra: Partial<EvidenceCandidate> = {},
): EvidenceCandidate => ({
  type,
  externalId: key,
  title,
  url: `https://site.example/${key}`,
  activityDates: ['2026-08-01'],
  ...extra,
});

const source = (type: SourcedEvidenceType, items: EvidenceCandidate[]): EvidenceSource => ({
  type,
  searchItems: jest.fn(async () => items),
  findByUrl: async () => ({ kind: 'NOT_RECOGNISED' }),
});
const broken = (type: SourcedEvidenceType): EvidenceSource => ({
  type,
  searchItems: async () => {
    throw new Error('down');
  },
  findByUrl: async () => ({ kind: 'NOT_RECOGNISED' }),
});

const filterByPeriod: FilterEvidenceByPeriod = (candidates) => candidates;

const setup = (
  sources: readonly EvidenceSource[],
  assigned: Assignment = peer,
): SuggestEvidenceDependencies => ({
  assignments: {
    findAssignment: async () => assigned,
    listByReviewer: async () => [assigned],
    updateStatus: async () => undefined,
  },
  reviews: { getReview: async () => review, listQuestions: async () => [question] },
  names: { listDisplayNames: async () => new Map() },
  sources,
  filterByPeriod,
  rovo: { suggestEvidence: jest.fn() },
  onFailure: jest.fn(),
  timeouts: { sourceMs: 50, llmMs: 50 },
});

const request = {
  actorAccountId: 'acc-me',
  reviewId: 'r1',
  assignmentId: 'a1',
  questionId: 'q1',
  text: '',
};

const sources = () => [
  source('JIRA', [
    item('JIRA', 'J-1', 'Bridge rollout', { description: 'secret words' }),
    item('JIRA', 'J-2', 'Billing fix'),
  ]),
  source('LOOM', [item('LOOM', 'L-1', 'Bridge demo', { detail: '1 min · Dec 10' })]),
];

describe('searchEvidence', () => {
  it('returns matching items, total and counts', async () => {
    const result = await searchEvidence({ ...request, text: 'bridge' }, setup(sources()));
    expect(result).toMatchObject({
      ok: true,
      value: { total: 2, counts: { JIRA: 1, LOOM: 1 } },
    });
    if (!result.ok) throw new Error('unreachable');
    expect(result.value.items.map((i) => i.externalId).sort()).toEqual(['J-1', 'L-1']);
  });

  it('applies the type filter and offset', async () => {
    const result = await searchEvidence(
      { ...request, text: '', types: ['JIRA'], offset: 1 },
      setup(sources()),
    );
    expect(result).toMatchObject({ ok: true, value: { total: 2, counts: { JIRA: 2, LOOM: 1 } } });
    if (!result.ok) throw new Error('unreachable');
    expect(result.value.items).toHaveLength(1);
  });

  it.each([
    ['another reviewer', { actorAccountId: 'acc-other' }, 'FORBIDDEN'],
    ['another review', { reviewId: 'r2' }, 'NOT_FOUND'],
  ])('only the reviewer who owns an open assignment can search (%s)', async (_l, change, code) => {
    const jira = source('JIRA', []);
    const result = await searchEvidence({ ...request, ...change }, setup([jira]));
    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(jira.searchItems).not.toHaveBeenCalled();
  });

  it('rejects a question that is not in the review', async () => {
    const result = await searchEvidence({ ...request, questionId: 'q9' }, setup(sources()));
    expect(result).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
  });

  it('rejects a non-string text and caps it at 100 characters', async () => {
    const bad = await searchEvidence(
      { ...request, text: 42 as unknown as string },
      setup(sources()),
    );
    expect(bad).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    const long = [source('JIRA', [item('JIRA', 'J-1', 'a'.repeat(100))])];
    const capped = await searchEvidence({ ...request, text: 'a'.repeat(500) }, setup(long));
    expect(capped).toMatchObject({ ok: true, value: { total: 1 } });
  });

  it("returns INTERNAL_ERROR 'Unable to load evidence' when every source failed", async () => {
    const result = await searchEvidence(request, setup([broken('JIRA'), broken('LOOM')]));
    expect(result).toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'Unable to load evidence' },
    });
  });

  it('one failed source still returns the others', async () => {
    const result = await searchEvidence(request, setup([broken('LOOM'), sources()[0]!]));
    expect(result).toMatchObject({ ok: true, value: { total: 2 } });
  });

  it('response items carry no description, activityDates, accountId or cache key', async () => {
    const result = await searchEvidence({ ...request, text: 'bridge' }, setup(sources()));
    expect(result).toBeDefined();
    const json = JSON.stringify(result);
    expect(json).not.toMatch(/secret words|activityDates|description|acc-me|acc-lucia|reviewer/i);
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    if (!result.ok) throw new Error('unreachable');
    expect(Object.keys(result.value.items[0] ?? {}).sort()).toEqual(
      ['detail', 'externalId', 'title', 'type', 'url'].filter(
        (k) => k in (result.value.items[0] ?? {}),
      ),
    );
  });

  it('never logs the search text', async () => {
    const deps = setup([broken('JIRA'), sources()[1]!]);
    const spies = [
      jest.spyOn(console, 'error'),
      jest.spyOn(console, 'warn'),
      jest.spyOn(console, 'log'),
    ];
    await searchEvidence({ ...request, text: 'confidential-term' }, deps);
    for (const spy of spies)
      expect(JSON.stringify(spy.mock.calls)).not.toContain('confidential-term');
    expect(JSON.stringify((deps.onFailure as jest.Mock).mock.calls)).not.toContain(
      'confidential-term',
    );
    spies.forEach((spy) => spy.mockRestore());
  });
});
