import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Assignment, Question, Review } from '../../../../shared/types';
import type { EvidenceCandidate, SourcedEvidenceType } from '../../../../evidence/domain/entities';
import type { EvidenceSource, FilterEvidenceByPeriod } from '../../../../evidence/domain/ports';
import type { EvidenceSelectionInput } from '../../entities';
import type { EvidenceCollectionCache } from '../../ports';
import { suggestEvidence, type SuggestEvidenceDependencies } from '../suggestEvidence';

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
  date = '2026-08-01',
  title = `Item ${key}`,
): EvidenceCandidate => ({
  type,
  externalId: key,
  title,
  url: `https://site.example/${key}`,
  activityDates: [date],
});

const source = (
  type: SourcedEvidenceType,
  searchItems: EvidenceSource['searchItems'],
): EvidenceSource => ({
  type,
  searchItems: jest.fn(searchItems),
  findByUrl: async () => ({ kind: 'NOT_RECOGNISED' }),
});

const found = (type: SourcedEvidenceType, ...items: EvidenceCandidate[]): EvidenceSource =>
  source(type, async () => items);
const broken = (type: SourcedEvidenceType): EvidenceSource =>
  source(type, async () => {
    throw new Error('down');
  });
const never = <T>(): Promise<T> => new Promise<T>(() => undefined);

/** Test double of the injected period filter. */
const filterByPeriod: FilterEvidenceByPeriod = (candidates, { periodFrom, periodTo }) =>
  candidates.filter((c) => c.activityDates.some((d) => d >= periodFrom && d <= periodTo));

const defaultSources = [
  found('JIRA', item('JIRA', 'J-old', '2026-07-02'), item('JIRA', 'J-new', '2026-09-02')),
  found('CONFLUENCE', item('CONFLUENCE', 'C-1', '2026-08-02')),
];

const setup = (
  overrides: Partial<SuggestEvidenceDependencies> = {},
  assigned = peer,
): {
  deps: SuggestEvidenceDependencies;
  suggest: jest.Mock<Promise<unknown>, [EvidenceSelectionInput]>;
  onFailure: jest.Mock;
} => {
  const suggest = jest.fn<Promise<unknown>, [EvidenceSelectionInput]>(async () => ({
    refs: ['e2', 'e1'],
  }));
  const onFailure = jest.fn();
  const deps: SuggestEvidenceDependencies = {
    assignments: {
      findAssignment: async () => assigned,
      listByReviewer: async () => [assigned],
      updateStatus: async () => undefined,
    },
    reviews: { getReview: async () => review, listQuestions: async () => [question] },
    names: {
      listDisplayNames: async () =>
        new Map([
          ['acc-lucia', 'Lucía Gómez'],
          ['acc-me', 'Marta Ruiz'],
        ]),
    },
    sources: defaultSources,
    filterByPeriod,
    rovo: { suggestEvidence: suggest },
    onFailure,
    timeouts: { sourceMs: 20, llmMs: 20 },
    ...overrides,
  };
  return { deps, suggest, onFailure };
};

const request = { actorAccountId: 'acc-me', reviewId: 'r1', assignmentId: 'a1', questionId: 'q1' };

const keys = async (deps: SuggestEvidenceDependencies): Promise<(string | undefined)[]> => {
  const result = await suggestEvidence(request, deps);
  if (!result.ok) throw new Error(result.error.code);
  return result.value.items.map((i) => i.externalId);
};

const fallbackOrder = ['J-new', 'C-1', 'J-old'];

describe('suggestEvidence access', () => {
  it.each([
    ['another reviewer', { actorAccountId: 'acc-other' }, 'FORBIDDEN'],
    ['another review', { reviewId: 'r2' }, 'NOT_FOUND'],
    ['an unknown question', { questionId: 'q9' }, 'NOT_FOUND'],
  ])('rejects %s without searching', async (_label, change, code) => {
    const jira = found('JIRA');
    const { deps, suggest } = setup({ sources: [jira] });
    const result = await suggestEvidence({ ...request, ...change }, deps);
    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(jira.searchItems).not.toHaveBeenCalled();
    expect(suggest).not.toHaveBeenCalled();
  });

  it('works for a self-review, searching the reviewee', async () => {
    const jira = found('JIRA', item('JIRA', 'J-1'));
    const self: Assignment = { ...peer, type: 'SELF', reviewerId: 'acc-lucia' };
    const { deps } = setup({ sources: [jira] }, self);
    const result = await suggestEvidence({ ...request, actorAccountId: 'acc-lucia' }, deps);
    expect(result.ok).toBe(true);
    expect(jira.searchItems).toHaveBeenCalledWith(
      expect.objectContaining({ subjectAccountId: 'acc-lucia', limit: 50 }),
    );
  });
});

describe('suggestEvidence results', () => {
  it('returns the LLM choice and order, field by field', async () => {
    const { deps, onFailure } = setup();
    const result = await suggestEvidence(request, deps);
    expect(result).toStrictEqual({
      ok: true,
      value: {
        selectedByRovo: true,
        total: 3,
        counts: { JIRA: 2, CONFLUENCE: 1 },
        items: [
          {
            type: 'CONFLUENCE',
            externalId: 'C-1',
            title: 'Item C-1',
            url: 'https://site.example/C-1',
          },
          {
            type: 'JIRA',
            externalId: 'J-new',
            title: 'Item J-new',
            url: 'https://site.example/J-new',
          },
        ],
      },
    });
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(onFailure).not.toHaveBeenCalled();
  });

  it('never returns or sends items outside the period', async () => {
    const { deps, suggest } = setup({
      sources: [found('JIRA', item('JIRA', 'J-out', '2026-06-30'), item('JIRA', 'J-in'))],
    });
    suggest.mockResolvedValue({ refs: ['e1'] });
    expect(await keys(deps)).toEqual(['J-in']);
    expect(suggest.mock.calls[0]?.[0].candidates).toEqual([
      { ref: 'e1', type: 'JIRA', title: 'Item J-in' },
    ]);
  });

  it('returns no items and skips the LLM without candidates', async () => {
    const { deps, suggest } = setup({ sources: [found('JIRA')] });
    const result = await suggestEvidence(request, deps);
    expect(result).toStrictEqual({
      ok: true,
      value: { items: [], selectedByRovo: false, total: 0, counts: {} },
    });
    expect(suggest).not.toHaveBeenCalled();
  });

  it('shows at most 5, in turns between sources, when the LLM is down', async () => {
    const many = (type: SourcedEvidenceType, prefix: string): EvidenceSource =>
      found(type, ...[1, 2, 3, 4].map((n) => item(type, `${prefix}${n}`, `2026-08-0${n}`)));
    const { deps } = setup({
      sources: [many('JIRA', 'J'), many('GOAL', 'G')],
      rovo: { suggestEvidence: () => Promise.reject(new Error('down')) },
    });
    expect(await keys(deps)).toEqual(['J4', 'G4', 'J3', 'G3', 'J2']);
  });
});

describe('suggestEvidence collection', () => {
  const memoryCache = (): EvidenceCollectionCache => {
    const store = new Map<string, readonly EvidenceCandidate[]>();
    return {
      get: async (k) => store.get(JSON.stringify(k)),
      put: async (k, items) => {
        store.set(JSON.stringify(k), items);
      },
    };
  };

  it('asks the sources once for two questions of one assignment', async () => {
    const jira = found('JIRA', item('JIRA', 'J-1'));
    const { deps } = setup({ sources: [jira], cache: memoryCache() });
    await suggestEvidence(request, deps);
    await suggestEvidence(request, deps);
    expect(jira.searchItems).toHaveBeenCalledTimes(1);
  });

  it('keys the collection by reviewer, reviewee and period', async () => {
    const cache = { get: jest.fn(async () => undefined), put: jest.fn(async () => undefined) };
    const { deps } = setup({ cache });
    await suggestEvidence(request, deps);
    expect(cache.get).toHaveBeenCalledWith(
      {
        reviewerId: 'acc-me',
        revieweeId: 'acc-lucia',
        periodFrom: '2026-07-01',
        periodTo: '2026-12-31',
      },
      expect.any(Date),
    );
  });

  it('carries total and counts of the whole collection and no description', async () => {
    const withDescription: EvidenceCandidate = {
      ...item('LOOM', 'L-1'),
      description: 'secret words',
      detail: '1 min · Dec 10',
    };
    const { deps, suggest } = setup({
      sources: [
        found('JIRA', item('JIRA', 'J-1'), item('JIRA', 'J-2')),
        found('LOOM', withDescription),
      ],
    });
    suggest.mockResolvedValue({ refs: ['e3'] });
    const result = await suggestEvidence(request, deps);
    expect(result).toMatchObject({ ok: true, value: { total: 3, counts: { JIRA: 2, LOOM: 1 } } });
    expect(JSON.stringify(result)).not.toContain('secret words');
    expect(JSON.stringify(suggest.mock.calls[0]?.[0])).not.toContain('secret words');
  });

  it('keeps the detail line of an item and nothing else extra', async () => {
    const loom: EvidenceCandidate = { ...item('LOOM', 'L-1'), detail: '1 min · Dec 10' };
    const { deps, suggest } = setup({ sources: [found('LOOM', loom)] });
    suggest.mockResolvedValue({ refs: ['e1'] });
    const result = await suggestEvidence(request, deps);
    expect(result).toMatchObject({
      ok: true,
      value: { items: [{ externalId: 'L-1', detail: '1 min · Dec 10' }] },
    });
  });

  it('gives the LLM at most 40 items of the collection', async () => {
    const many = Array.from({ length: 45 }, (_, n) => item('JIRA', `J-${n}`));
    const { deps, suggest } = setup({ sources: [found('JIRA', ...many)] });
    await suggestEvidence(request, deps);
    expect(suggest.mock.calls[0]?.[0].candidates).toHaveLength(40);
  });
});

describe('suggestEvidence failures', () => {
  it.each([
    ['failing', broken('GOAL')],
    ['slow', source('GOAL', () => never())],
  ])('continues without a %s source', async (_label, bad) => {
    const { deps, onFailure } = setup({ sources: [...defaultSources, bad] });
    expect(await keys(deps)).toHaveLength(2);
    expect(onFailure).toHaveBeenCalledWith('GOAL', expect.any(Error));
  });

  it('fails when every source fails', async () => {
    const sources = (['JIRA', 'CONFLUENCE', 'BITBUCKET', 'GOAL'] as const).map(broken);
    const { deps, suggest } = setup({ sources });
    const result = await suggestEvidence(request, deps);
    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(suggest).not.toHaveBeenCalled();
  });

  it.each([
    ['down', () => Promise.reject(new Error('down'))],
    ['slow', () => never<unknown>()],
    ['invalid', async () => ({ refs: ['e1'], score: 5 })],
    ['empty', async () => ({ refs: [] })],
  ])('falls back when the LLM is %s', async (_label, suggestFn) => {
    const { deps, onFailure } = setup({ rovo: { suggestEvidence: suggestFn } });
    expect(await keys(deps)).toEqual(fallbackOrder);
    expect(await suggestEvidence(request, deps)).toMatchObject({
      value: { selectedByRovo: false },
    });
    expect(onFailure).toHaveBeenCalledWith('LLM', expect.any(Error));
  });
});

describe('suggestEvidence anonymity (D-03)', () => {
  it('sends the LLM no names, accountIds or URLs', async () => {
    const title = 'Marta and lucia gomez pair, acc-me https://site.example/x';
    const { deps, suggest } = setup({
      sources: [found('JIRA', item('JIRA', 'J-1', '2026-08-01', title))],
    });
    await suggestEvidence(request, deps);
    expect(suggest).toHaveBeenCalledTimes(1);
    const sent = JSON.stringify(suggest.mock.calls[0]?.[0]);
    expect(sent).not.toMatch(/marta|ruiz|luc[ií]a|g[oó]mez|acc-|https?:/i);
  });

  it.each([
    ['cannot be read', () => Promise.reject(new Error('down'))],
    ['are incomplete', async () => new Map([['acc-lucia', 'Lucía Gómez']])],
  ])('does not call the LLM when names %s', async (_label, listDisplayNames) => {
    const { deps, suggest, onFailure } = setup({ names: { listDisplayNames } });
    expect(await suggestEvidence(request, deps)).toMatchObject({
      value: { selectedByRovo: false },
    });
    expect(await keys(deps)).toEqual(fallbackOrder);
    expect(suggest).not.toHaveBeenCalled();
    expect(onFailure).toHaveBeenCalledWith('NAMES', expect.any(Error));
  });
});
