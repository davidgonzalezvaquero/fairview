import type {
  EvidenceSuggestionView,
  Result,
  SearchEvidenceRequest,
  SearchEvidenceResponse,
} from '@shared/types';
import {
  createEvidenceSearch,
  type EvidenceSearchState,
  type SearchTarget,
} from '../evidenceSearchController';

const target: SearchTarget = { reviewId: 'r1', assignmentId: 'a1', questionId: 'q1' };

const row = (key: string): EvidenceSuggestionView => ({
  type: 'JIRA',
  externalId: key,
  title: key,
  url: `https://x.test/${key}`,
});

interface Deferred {
  readonly request: SearchEvidenceRequest;
  resolve(result: Result<SearchEvidenceResponse>): void;
}

const setup = () => {
  const calls: Deferred[] = [];
  const api = {
    searchEvidence: jest.fn(
      (request: SearchEvidenceRequest) =>
        new Promise<Result<SearchEvidenceResponse>>((resolve) => {
          calls.push({ request, resolve });
        }),
    ),
  };
  const states: EvidenceSearchState[] = [];
  const search = createEvidenceSearch(api, (state) => states.push(state));
  const last = () => states[states.length - 1];
  return { api, calls, search, last, states };
};

const reply = (keys: string[], total = keys.length): Result<SearchEvidenceResponse> => ({
  ok: true,
  value: { items: keys.map(row), total, counts: { JIRA: total } },
});

const flush = async () => {
  for (let i = 0; i < 5; i += 1) await Promise.resolve();
};

describe('evidence search controller', () => {
  beforeEach(() => jest.useFakeTimers());
  afterEach(() => jest.useRealTimers());

  it('stays idle with no text and no type', () => {
    const { api, search, states } = setup();
    search.update(target, { text: '   ', page: 0 });
    jest.advanceTimersByTime(1000);
    expect(api.searchEvidence).not.toHaveBeenCalled();
    expect(states).toEqual([]);
  });

  it('returns to idle when the text is cleared', async () => {
    const { calls, search, last } = setup();
    search.update(target, { text: 'x', page: 0 });
    jest.advanceTimersByTime(300);
    calls[0]?.resolve(reply(['a']));
    await flush();
    search.update(target, { text: '', page: 0 });
    expect(last()).toMatchObject({ status: 'idle', items: [], total: 0 });
  });

  it('debounces typing into one request', () => {
    const { api, search } = setup();
    search.update(target, { text: 'b', page: 0 });
    jest.advanceTimersByTime(200);
    search.update(target, { text: 'br', page: 0 });
    jest.advanceTimersByTime(200);
    search.update(target, { text: 'bri', page: 0 });
    expect(api.searchEvidence).not.toHaveBeenCalled();
    jest.advanceTimersByTime(300);
    expect(api.searchEvidence).toHaveBeenCalledTimes(1);
    expect(api.searchEvidence).toHaveBeenCalledWith({
      ...target,
      text: 'bri',
      types: undefined,
      offset: 0,
    });
  });

  it('a late response of an old text does not overwrite a newer one', async () => {
    const { calls, search, last } = setup();
    search.update(target, { text: 'old', page: 0 });
    jest.advanceTimersByTime(300);
    search.update(target, { text: 'new', page: 0 });
    jest.advanceTimersByTime(300);
    calls[1]?.resolve(reply(['new-1']));
    await flush();
    calls[0]?.resolve(reply(['old-1', 'old-2']));
    await flush();
    expect(last()).toMatchObject({ status: 'ready', items: [row('new-1')] });
  });

  it('changing question resets items', async () => {
    const { calls, search, last } = setup();
    search.update(target, { text: 'x', page: 0 });
    jest.advanceTimersByTime(300);
    calls[0]?.resolve(reply(['a']));
    await flush();
    search.update({ ...target, questionId: 'q2' }, { text: 'x', page: 0 });
    expect(last()).toMatchObject({ status: 'loading', items: [] });
  });

  it('maps a type and a page to the request and appends the next page', async () => {
    const { api, calls, search, last } = setup();
    search.update(target, { text: 'x', type: 'LOOM', page: 0 });
    jest.advanceTimersByTime(300);
    calls[0]?.resolve(reply(['a', 'b'], 12));
    await flush();
    search.update(target, { text: 'x', type: 'LOOM', page: 1 });
    jest.advanceTimersByTime(300);
    expect(api.searchEvidence).toHaveBeenLastCalledWith({
      ...target,
      text: 'x',
      types: ['LOOM'],
      offset: 10,
    });
    calls[1]?.resolve(reply(['c'], 12));
    await flush();
    expect(last()).toMatchObject({ status: 'ready', total: 12, items: [row('a'), row('b'), row('c')] });
  });

  it('browses everything when asked, with no text and no type', () => {
    const { api, search } = setup();
    search.update(target, { text: '', page: 0, browse: true });
    jest.advanceTimersByTime(300);
    expect(api.searchEvidence).toHaveBeenCalledWith({
      ...target,
      text: '',
      types: undefined,
      offset: 0,
    });
  });

  it('searches with a type alone', () => {
    const { api, search } = setup();
    search.update(target, { text: '', type: 'GOAL', page: 0 });
    jest.advanceTimersByTime(300);
    expect(api.searchEvidence).toHaveBeenCalledTimes(1);
  });

  it('an error result sets status error', async () => {
    const { calls, search, last } = setup();
    search.update(target, { text: 'x', page: 0 });
    jest.advanceTimersByTime(300);
    calls[0]?.resolve({ ok: false, error: { code: 'INTERNAL_ERROR', message: 'no' } });
    await flush();
    expect(last()).toMatchObject({ status: 'error', items: [] });
  });

  it('ignores a response after dispose', async () => {
    const { calls, search, states } = setup();
    search.update(target, { text: 'x', page: 0 });
    jest.advanceTimersByTime(300);
    const before = states.length;
    search.dispose();
    calls[0]?.resolve(reply(['a']));
    await flush();
    expect(states).toHaveLength(before);
  });
});
