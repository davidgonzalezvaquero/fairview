import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Rating, Result } from '../../../../shared/types';
import {
  dataset,
  hr,
  idOf,
  keyOf,
  makeDependencies,
  manager,
  project,
  questions as questionsFixture,
  review,
  summary,
  type PersonSeed,
} from '../__fixtures__/insightFakes';
import { buildGapReading } from '../buildGapReading';
import { getInsights } from '../getInsights';
import { getPersonAnswers } from '../getPersonAnswers';
import { getReviewThemes } from '../getReviewThemes';

const unwrap = <T>(result: Result<T>): T => {
  if (!result.ok) throw new Error(result.error.code);
  return result.value;
};

const codeOf = <T>(result: Result<T>): string => (result.ok ? 'OK' : result.error.code);

const expectNoIdentifiers = (payload: unknown): void => {
  expect(findPeerAuthorLeak(payload)).toBeUndefined();
  const json = JSON.stringify(payload);
  for (const secret of ['acc-', 'asg-', 'ans-', 'assignmentId', 'answerId']) {
    expect(json).not.toContain(secret);
  }
};

const three: readonly PersonSeed[] = [{ n: 1 }, { n: 2 }, { n: 3 }];
const request = { reviewId: 'r1', viewer: hr };
const detect = jest.fn(async () => ({
  ok: true as const,
  value: [{ title: 'Estimates', tone: 'CONCERN' as const, refs: ['c1', 'c2', 'c3'] }],
}));

describe('eligibility', () => {
  it.each([
    { submittedPeers: 0 as const },
    { submittedPeers: 1 as const },
    { submittedPeers: 2 as const },
    { removedPeer: true },
  ])('uses no peer data of a person with %p', async (seed) => {
    const data = dataset({ n: 1, ...seed, peers: [1, 1, 1] }, { n: 2 }, { n: 3 }, { n: 4 });
    const deps = makeDependencies(data, {
      projects: [project('ATL', [1, 2, 3, 4])],
      summary: summary(1),
    });

    const view = unwrap(await getInsights(request, deps));
    expect(view.people.find((row) => row.personKey === keyOf(1))).toMatchObject({
      selfAverage: 4,
      peersHidden: true,
      peersAverage: null,
      gap: null,
      evidencePercentage: null,
    });
    expect(view.projects?.rows[0]?.overall).toEqual({
      value: 4,
      delta: 0,
      band: 'SIMILAR_OR_HIGHER',
    });

    const panel = unwrap(await getPersonAnswers({ ...request, personKey: keyOf(1) }, deps));
    expect(panel).toMatchObject({ peersHidden: true, peersAverage: null, summary: undefined });
    expect(panel.questions[0]).toMatchObject({
      selfRating: 4,
      selfComment: 'Self comment 1 q1',
      peers: [],
      peersAverage: null,
      peerAnswersWithEvidence: null,
    });
    expect(JSON.stringify(panel)).not.toContain('Peer comment');
    expect(deps.summaries.findSummary).not.toHaveBeenCalled();

    detect.mockClear();
    await getReviewThemes(request, { ...deps, detect });
    expect(JSON.stringify(detect.mock.calls)).not.toContain('Peer comment 1 ');
  });

  it('hides peer KPIs with only 2 eligible people', async () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 2 });
    const view = unwrap(await getInsights(request, makeDependencies(data)));
    expect(view.aggregatesHidden).toBe(false);
    expect(view.kpis?.completion).toEqual({ percentage: 92, submitted: 11, expected: 12 });
    expect(view.kpis?.peerReviewsSubmitted).toEqual({
      submitted: 8,
      expected: 9,
      notSubmitted: 1,
    });
    expect(view.kpis?.ratingsWithEvidence).toBeUndefined();
    expect(view.kpis?.selfPeersGap).toBeUndefined();
  });
});

describe('getInsights', () => {
  it('sends rows but no aggregate for a selection of 2', async () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3, teamId: 't2' });
    const view = unwrap(
      await getInsights(
        { ...request, teamId: 't1' },
        makeDependencies(data, { projects: [project('ATL', [1, 2, 3])] }),
      ),
    );
    expect(view.aggregatesHidden).toBe(true);
    expect(view.people).toHaveLength(2);
    for (const key of ['kpis', 'projects', 'calibration'] as const) {
      expect(view[key]).toBeUndefined();
    }
  });

  it('calculates averages, gaps and evidence rounding halves up', async () => {
    const data = dataset(
      { n: 1, self: 5, peers: [2, 3, 3], peerEvidence: false },
      { n: 2, self: 3, peers: [4, 4, 5] },
      { n: 3, self: null, peers: [1, 5, 5] },
    );
    const view = unwrap(await getInsights(request, makeDependencies(data)));
    expect(view.people.map((row) => [row.selfAverage, row.peersAverage, row.gap])).toEqual([
      [5, 2.7, 2.3],
      [3, 4.3, -1.3],
      [null, 3.7, null],
    ]);
    expect(view.kpis?.selfPeersGap).toEqual({
      value: 0.5,
      direction: 'SELF_HIGHER',
      reading: 'Peers rate 0.5 points lower than self-reviews',
    });
    expect(view.kpis?.ratingsWithEvidence).toEqual({ percentage: 67, extremePercentage: 100 });
    expectNoIdentifiers(view);
  });

  it('reads the gap with its number, and has no reading without a value', async () => {
    const view = unwrap(
      await getInsights(
        request,
        makeDependencies(
          dataset(
            { n: 1, self: 5, peers: [3, 3, 3] },
            { n: 2, self: 4, peers: [3, 3, 3] },
            { n: 3, self: 4, peers: [3, 3, 3] },
          ),
        ),
      ),
    );
    // Gaps 2, 1, 1: mean 1.3.
    expect(view.kpis?.selfPeersGap?.reading).toBe('Peers rate 1.3 points lower than self-reviews');

    const none = unwrap(
      await getInsights(
        request,
        makeDependencies(dataset({ n: 1, self: null }, { n: 2, self: null }, { n: 3, self: null })),
      ),
    );
    expect(none.kpis?.selfPeersGap).toEqual({ value: null, direction: null, reading: null });
  });

  it('reads an equal gap', () => {
    expect(buildGapReading(0, 'EQUAL')).toBe('Peers rate the same as self-reviews');
  });

  it.each([
    [1, 'SELF_HIGHER', 'Peers rate 1.0 point lower than self-reviews'],
    [2.5, 'SELF_HIGHER', 'Peers rate 2.5 points lower than self-reviews'],
    [-1.2, 'PEERS_HIGHER', 'Peers rate 1.2 points higher than self-reviews'],
    [null, null, null],
  ] as const)('reads gap %p (%s)', (value, direction, text) => {
    expect(buildGapReading(value, direction)).toBe(text);
  });

  it.each([
    [0, undefined],
    [1, { count: 1, text: '1 user hidden: fewer than 3 peer answers' }],
    [2, { count: 2, text: '2 users hidden: fewer than 3 peer answers' }],
  ] as const)('notes %p hidden users', async (hidden, expected) => {
    const seeds: PersonSeed[] = [
      { n: 1 },
      { n: 2 },
      { n: 3 },
      { n: 4 },
      ...Array.from({ length: hidden }, (_, i): PersonSeed => ({ n: 5 + i, submittedPeers: 2 })),
    ];
    const view = unwrap(await getInsights(request, makeDependencies(dataset(...seeds))));
    expect(view.hiddenPeople).toEqual(expected);
  });

  it('has no hidden-people note when the aggregates are hidden', async () => {
    const data = dataset({ n: 1, submittedPeers: 1 }, { n: 2 }, { n: 3, teamId: 't2' });
    const view = unwrap(await getInsights({ ...request, teamId: 't1' }, makeDependencies(data)));
    expect(view.aggregatesHidden).toBe(true);
    expect(view.hiddenPeople).toBeUndefined();
    expect(view.competencies).toBeUndefined();
  });

  it('pairs self and peers by competency', async () => {
    const data = dataset(
      { n: 1, self: 5, peers: [3, 3, 3] },
      { n: 2, self: 3, peers: [3, 3, 3] },
      { n: 3, self: null, peers: [3, 3, 3] },
    );
    const renamed = questionsFixture.map((q) =>
      q.id === 'q1' ? { ...q, title: 'Delivers on commitments' } : q,
    );
    const deps = makeDependencies(data);
    deps.reviews.listQuestions.mockResolvedValue(renamed);
    const view = unwrap(await getInsights(request, deps));
    expect(view.competencies).toEqual([
      { key: 'delivery', competency: 'Delivery', selfAverage: 4, peersAverage: 3 },
      { key: 'teamwork', competency: 'Teamwork', selfAverage: 4, peersAverage: 3 },
    ]);
    expectNoIdentifiers(view);
  });

  it('warns only when someone rates themselves more than 1 point above their peers', async () => {
    const data = dataset(
      { n: 1, self: 5, peers: [3, 3, 3] },
      { n: 2, self: 4, peers: [3, 3, 3] },
      { n: 3, self: 1, peers: [4, 4, 4] },
    );
    const view = unwrap(await getInsights(request, makeDependencies(data)));
    expect(view.people.map((row) => [row.gap, row.gapWarning])).toEqual([
      [2, true],
      [1, false],
      [-3, false],
    ]);
  });

  it('pools two questions of the same competency into one pair', async () => {
    const base = dataset(
      { n: 1, self: 5, peers: [4, 4, 4] },
      { n: 2, self: 5, peers: [4, 4, 4] },
      { n: 3, self: 5, peers: [4, 4, 4] },
    );
    const data = {
      ...base,
      answers: base.answers.map((answer) =>
        answer.questionId === 'q2' ? { ...answer, rating: 2 as Rating } : answer,
      ),
    };
    const shared = questionsFixture.map((q) => ({
      ...q,
      competency: q.id === 'q1' ? 'Delivery' : ' DELIVERY',
    }));
    const deps = makeDependencies(data);
    deps.reviews.listQuestions.mockResolvedValue(shared);
    const view = unwrap(await getInsights(request, deps));
    expect(view.competencies).toEqual([
      { key: 'delivery', competency: 'Delivery', selfAverage: 3.5, peersAverage: 3 },
    ]);
  });

  it('gives no peers average to a selection with fewer than 3 eligible users', async () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3, submittedPeers: 2 });
    const view = unwrap(await getInsights(request, makeDependencies(data)));
    expect(view.competencies?.map((pair) => pair.peersAverage)).toEqual([null, null]);
    expect(view.competencies?.map((pair) => pair.selfAverage)).toEqual([4, 4]);
  });

  it('shows the Peers avg column with one decimal', async () => {
    const base = dataset({ n: 1, peers: [3, 3, 3] }, { n: 2 }, { n: 3 });
    const sample = base.answers.find((answer) => answer.assignmentId === 'asg-1-A');
    if (!sample) throw new Error('Missing peer answer');
    // 38 / 11 = 3.4545..., shown as 3.5.
    const extra = [1, 2, 3, 4, 5].map((i) => ({ ...sample, id: `extra-${i}`, rating: 4 as const }));
    const data = { ...base, answers: [...base.answers, ...extra] };

    const view = unwrap(await getInsights(request, makeDependencies(data)));

    expect(view.people[0]?.peersAverage).toBe(3.5);
  });

  it('orders by name only, never by rating or team, so a missing team name cannot reorder it', async () => {
    const data = dataset(
      { n: 3, peers: [1, 1, 1] },
      { n: 1, teamId: 't2', peers: [5, 5, 5] },
      { n: 2, peers: [5, 5, 5] },
    );
    const withTeams = unwrap(await getInsights(request, makeDependencies(data)));
    const deps = makeDependencies(data);
    jest.spyOn(deps.teams, 'listTeamNames').mockResolvedValue(new Map());
    const withoutTeams = unwrap(await getInsights(request, deps));

    const order = ['Person 1', 'Person 2', 'Person 3'];
    expect(withTeams.people.map((row) => row.displayName)).toEqual(order);
    expect(withoutTeams.people.map((row) => row.displayName)).toEqual(order);
  });

  it('sends calibration only once the review is Closed (D-03)', async () => {
    const data = dataset(...three);
    const open = makeDependencies(data, { review: { ...review, status: 'OPEN' } });

    expect(unwrap(await getInsights(request, open)).calibration).toBeUndefined();
    expect(unwrap(await getInsights(request, makeDependencies(data))).calibration).toBeDefined();
  });

  it('limits a manager to their team and never sends calibration', async () => {
    const data = dataset(
      { n: 1, manager: 'acc-boss' },
      { n: 2, manager: 'acc-boss' },
      { n: 3, manager: 'acc-boss' },
      { n: 4, teamId: 't2' },
    );
    const deps = makeDependencies(data);
    const view = unwrap(await getInsights({ reviewId: 'r1', viewer: manager }, deps));
    expect(view.people.map((row) => row.personKey)).toEqual([keyOf(1), keyOf(2), keyOf(3)]);
    expect(view.filters.teams).toEqual([{ id: 't1', name: 'Atlas' }]);
    expect(view.calibration).toBeUndefined();
    expect(
      codeOf(
        await getPersonAnswers({ reviewId: 'r1', viewer: manager, personKey: keyOf(4) }, deps),
      ),
    ).toBe('NOT_FOUND');
    expect(codeOf(await getPersonAnswers({ ...request, personKey: 'nope' }, deps))).toBe(
      'NOT_FOUND',
    );
    expect(unwrap(await getInsights(request, deps)).calibration).toBeDefined();
  });

  it('builds the heatmap reference from the manager scope, not from the whole review', async () => {
    const data = dataset(
      { n: 1, manager: 'acc-boss', peers: [3, 3, 3] },
      { n: 2, manager: 'acc-boss', peers: [3, 3, 3] },
      { n: 3, manager: 'acc-boss', peers: [3, 3, 3] },
      { n: 4, teamId: 't2', peers: [5, 5, 5] },
      { n: 5, teamId: 't2', peers: [5, 5, 5] },
      { n: 6, teamId: 't2', peers: [5, 5, 5] },
    );
    const deps = makeDependencies(data, { projects: [project('ATL', [1, 2, 3])] });
    const asManager = unwrap(await getInsights({ reviewId: 'r1', viewer: manager }, deps));
    expect(asManager.projects?.reviewAverage).toBe(3);
    expect(asManager.projects?.rows[0]?.overall).toEqual({
      value: 3,
      delta: 0,
      band: 'SIMILAR_OR_HIGHER',
    });
    // HR sees the whole review, and team filters never move the reference.
    const asHr = unwrap(await getInsights({ ...request, teamId: 't1' }, deps));
    expect(asHr.projects?.reviewAverage).toBe(4);
    expect(asHr.projects?.rows[0]?.overall?.band).toBe('CLEARLY_LOWER');
    expect(asHr.projects?.rows[0]?.signal).toEqual({ kind: 'POSSIBLE_CONTEXT_ISSUE' });
  });

  it('rejects participants and foreign managers in every read, review or not', async () => {
    const viewer = { actorAccountId: idOf(1), isHrAdmin: false };
    for (const stored of [review, null]) {
      const deps = makeDependencies(dataset(...three), { review: stored });
      const input = { reviewId: 'r1', viewer };
      expect(codeOf(await getInsights(input, deps))).toBe('FORBIDDEN');
      expect(codeOf(await getPersonAnswers({ ...input, personKey: keyOf(1) }, deps))).toBe(
        'FORBIDDEN',
      );
      expect(codeOf(await getReviewThemes(input, { ...deps, detect }))).toBe('FORBIDDEN');
    }
  });

  it('does not reveal a Draft to its managers: FORBIDDEN in every read', async () => {
    const draft = { ...review, status: 'DRAFT' as const };
    const deps = makeDependencies(
      dataset({ n: 1, manager: 'acc-boss' }, { n: 2, manager: 'acc-boss' }, { n: 3 }),
      { review: draft },
    );
    const input = { reviewId: 'r1', viewer: manager };

    expect(codeOf(await getInsights(input, deps))).toBe('FORBIDDEN');
    expect(codeOf(await getPersonAnswers({ ...input, personKey: keyOf(1) }, deps))).toBe(
      'FORBIDDEN',
    );
    expect(codeOf(await getReviewThemes(input, { ...deps, detect }))).toBe('FORBIDDEN');
  });

  it.each([
    [{ review: { ...review, status: 'DRAFT' as const } }, {}, 'VALIDATION_ERROR'],
    [{ review: null }, {}, 'NOT_FOUND'],
    [{}, { teamId: 'nope' }, 'VALIDATION_ERROR'],
    [{}, { projectKey: 'NOPE' }, 'VALIDATION_ERROR'],
    [{ names: new Map<string, string>() }, {}, 'INTERNAL_ERROR'],
  ])('fails with %p %p', async (overrides, filter, code) => {
    const deps = makeDependencies(dataset(...three), overrides);
    expect(codeOf(await getInsights({ ...request, ...filter }, deps))).toBe(code);
  });
});

describe('getPersonAnswers', () => {
  const evidence = (answerId: string) => ({
    id: 'ev',
    answerId,
    type: 'JIRA' as const,
    title: 'Self only title',
    url: 'https://site.atlassian.net/browse/SELF-1',
    suggestedByRovo: false,
  });

  it('lists self evidence only inside selfEvidence and counts peer evidence', async () => {
    const deps = makeDependencies(dataset(...three), { summary: summary(1) });
    // A peer evidence item slipping in from the adapter must still never be sent.
    deps.data.listSelfEvidence.mockResolvedValue([
      evidence('ans-asg-1-self-q1'),
      { ...evidence('ans-asg-1-A-q1'), title: 'Peer secret', url: 'https://x.test/PEER-9' },
    ]);
    const panel = unwrap(await getPersonAnswers({ ...request, personKey: keyOf(1) }, deps));

    expect(panel.questions.map((q) => q.order)).toEqual([1, 2]);
    expect(panel.questions[0]?.selfEvidence).toEqual([
      { type: 'JIRA', title: 'Self only title', url: 'https://site.atlassian.net/browse/SELF-1' },
    ]);
    expect(panel.questions[0]?.peers.map((p) => p.label)).toEqual(['A', 'B', 'C']);
    expect(panel.questions[0]?.peerAnswersWithEvidence).toBe(3);
    expect(panel.summary).toEqual({
      strengths: 'Clear',
      whereToGrow: 'Estimates',
      context: '',
      generatedAt: '2026-07-16T00:00:00.000Z',
    });
    const json = JSON.stringify(panel);
    expect(json).not.toContain('Peer secret');
    expect(json).not.toContain('PEER-9');
    expectNoIdentifiers(panel);
  });

  it('shows nothing of a self-review that is not submitted', async () => {
    const deps = makeDependencies(dataset({ n: 1, self: null }, { n: 2 }));
    const panel = unwrap(await getPersonAnswers({ ...request, personKey: keyOf(1) }, deps));
    expect(panel).toMatchObject({ selfSubmitted: false, selfAverage: null, gap: null });
    expect(panel.questions[0]).toMatchObject({ selfRating: null, selfEvidence: [] });
    expect(panel.questions[0]?.selfComment).toBeUndefined();
    expect(deps.data.listSelfEvidence).not.toHaveBeenCalled();
  });

  it('marks a sample review so the page shows Sample (D-07), and only then', async () => {
    const sample = makeDependencies(dataset(...three), { review: { ...review, isSample: true } });
    const real = makeDependencies(dataset(...three));

    const samplePanel = unwrap(await getPersonAnswers({ ...request, personKey: keyOf(1) }, sample));
    const realPanel = unwrap(await getPersonAnswers({ ...request, personKey: keyOf(1) }, real));

    expect(samplePanel.isSample).toBe(true);
    expect(realPanel.isSample).toBeUndefined();
  });
});

describe('getReviewThemes', () => {
  beforeEach(() => detect.mockClear());

  it('sends only refs, competencies and comments and counts mentions itself', async () => {
    const deps = { ...makeDependencies(dataset(...three)), detect };
    const view = unwrap(await getReviewThemes(request, deps));
    expect(view).toEqual({
      hidden: false,
      themes: [
        {
          title: 'Estimates',
          tone: 'CONCERN',
          mentions: 3,
          scope: { kind: 'TEAM', name: 'Atlas' },
        },
      ],
    });
    expect(detect).toHaveBeenCalledWith({
      comments: expect.arrayContaining([
        { ref: 'c1', competency: 'Delivery', text: 'Peer comment 1 q1' },
      ]),
      redactedNames: expect.arrayContaining(['Person 1']),
    });
    const [[material]] = detect.mock.calls as unknown as [[{ comments: readonly object[] }]];
    expectNoIdentifiers(material);
    expect(JSON.stringify(material.comments)).not.toContain('Self comment');
    expectNoIdentifiers(view);
  });

  it('is hidden with comments about only 2 people', async () => {
    const data = dataset({ n: 1 }, { n: 2 }, { n: 3, comments: false });
    const result = await getReviewThemes(request, { ...makeDependencies(data), detect });
    expect(unwrap(result)).toEqual({ hidden: true, themes: [] });
    expect(detect).not.toHaveBeenCalled();
  });

  it('shows no themes while the review is Open and never calls the LLM', async () => {
    const deps = {
      ...makeDependencies(dataset(...three), { review: { ...review, status: 'OPEN' } }),
      detect,
    };
    expect(unwrap(await getReviewThemes(request, deps))).toEqual({ hidden: true, themes: [] });
    expect(detect).not.toHaveBeenCalled();
    expect(deps.themes.findThemes).not.toHaveBeenCalled();
  });

  it('calls the LLM once per closed review and stores only the refs it used', async () => {
    const deps = { ...makeDependencies(dataset(...three)), detect };
    const first = unwrap(await getReviewThemes(request, deps));
    const second = unwrap(await getReviewThemes(request, deps));
    expect(second).toEqual(first);
    expect(detect).toHaveBeenCalledTimes(1);
    expect(deps.themes.saveThemes).toHaveBeenCalledTimes(1);
    const stored = deps.themes.saveThemes.mock.calls[0]?.[1];
    expect([...(stored?.revieweeByRef ?? [])]).toEqual([
      ['c1', idOf(1)],
      ['c2', idOf(2)],
      ['c3', idOf(3)],
    ]);
  });

  it('filters the stored themes by scope without calling the LLM', async () => {
    const data = dataset(
      { n: 1 },
      { n: 2 },
      { n: 3 },
      { n: 4, teamId: 't2' },
      { n: 5, teamId: 't2' },
      { n: 6, teamId: 't2' },
    );
    const storedThemes = {
      drafts: [
        { title: 'Estimates', tone: 'CONCERN' as const, refs: ['c1', 'c2', 'c3', 'c4', 'c5'] },
        { title: 'Mentoring', tone: 'STRENGTH' as const, refs: ['c1', 'c2', 'c4', 'c6'] },
      ],
      revieweeByRef: new Map([1, 2, 3, 4, 5, 6].map((n) => [`c${n}`, idOf(n)])),
    };
    const deps = { ...makeDependencies(data, { storedThemes }), detect };

    const team = unwrap(await getReviewThemes({ ...request, teamId: 't1' }, deps));
    expect(team.themes).toEqual([
      { title: 'Estimates', tone: 'CONCERN', mentions: 3, scope: { kind: 'TEAM', name: 'Atlas' } },
    ]);
    const all = unwrap(await getReviewThemes(request, deps));
    expect(all.themes.map((theme) => [theme.title, theme.mentions])).toEqual([
      ['Estimates', 5],
      ['Mentoring', 4],
    ]);
    expect(detect).not.toHaveBeenCalled();
    expect(deps.themes.saveThemes).not.toHaveBeenCalled();
  });

  it('never calls the LLM without every name', async () => {
    const names = new Map([[idOf(1), 'Person 1']]);
    const deps = { ...makeDependencies(dataset(...three), { names }), detect };
    expect(codeOf(await getReviewThemes(request, deps))).toBe('INTERNAL_ERROR');
    expect(detect).not.toHaveBeenCalled();
  });
});

describe('photos in Ratings by user', () => {
  it('puts each reviewed person their own photo and leaves it out when there is none', async () => {
    const deps = makeDependencies(dataset(...three));
    const avatars = {
      listAvatarUrls: jest.fn(
        async () => new Map([[idOf(1), 'https://avatar.example/1.png']]),
      ),
    };

    const view = unwrap(await getInsights(request, { ...deps, avatars }));

    expect(avatars.listAvatarUrls).toHaveBeenCalledWith('r1');
    expect(view.people.find((row) => row.personKey === keyOf(1))?.avatarUrl).toBe(
      'https://avatar.example/1.png',
    );
    expect(view.people.find((row) => row.personKey === keyOf(2))).not.toHaveProperty('avatarUrl');
    expectNoIdentifiers(view);
  });

  it('shows no photo without an avatar reader', async () => {
    const view = unwrap(await getInsights(request, makeDependencies(dataset(...three))));
    expect(view.people.every((row) => row.avatarUrl === undefined)).toBe(true);
  });
});
