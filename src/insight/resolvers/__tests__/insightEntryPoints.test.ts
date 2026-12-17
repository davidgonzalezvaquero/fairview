import { participantNameReader } from '../../../answer/infrastructure/participantNameReader';
import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { reviewViews } from '../../../review/infrastructure/dependencies';
import { handler as getPersonSummaryAction } from '../../../rovo/resolvers/getPersonSummaryAction';
import { handler as getProjectSignalsAction } from '../../../rovo/resolvers/getProjectSignalsAction';
import { handler as getReviewThemesAction } from '../../../rovo/resolvers/getReviewThemesAction';
import { handler as getTeamOverviewAction } from '../../../rovo/resolvers/getTeamOverviewAction';
import { forgeLlmInsightsGateway } from '../../../rovo/infrastructure/forgeLlmInsightsGateway';
import { findPeerAuthorLeak } from '../../../shared/anonymity';
import type { Evidence, ReviewDetailView } from '../../../shared/types';
import {
  dataset,
  idOf,
  namesFor,
  project,
  questions,
  review,
  summary,
  teamNames,
} from '../../domain/services/__fixtures__/insightFakes';
import { forgeSummaryJobQueue } from '../../infrastructure/forgeSummaryJobQueue';
import { userProjectMembershipReader } from '../../infrastructure/jiraProjectMembershipReader';
import { sha256PersonKeyProvider } from '../../infrastructure/sha256PersonKeyProvider';
import { sqlInsightDataReader } from '../../infrastructure/sqlInsightDataReader';
import { sqlInsightReviewRepository } from '../../infrastructure/sqlInsightReviewRepository';
import { sqlParticipantListReader } from '../../infrastructure/sqlParticipantListReader';
import { sqlPersonSummaryRepository } from '../../infrastructure/sqlPersonSummaryRepository';
import { sqlSubmissionPresenceReader } from '../../infrastructure/sqlSubmissionPresenceReader';
import { teamworkGraphTeamNameReader } from '../../infrastructure/teamworkGraphTeamNameReader';
import { handler as closeReview } from '../closeReview';
import { handler as getInsights } from '../getInsights';
import { handler as getPersonAnswers } from '../getPersonAnswers';
import { handler as getReviewThemes } from '../getReviewThemes';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../../../identity/infrastructure/sqlAppConfigStore', () => ({
  sqlAppConfigStore: {
    getHrAccess: jest.fn(async () => ({ hrGroups: ['hr-group'], includeJiraAdmins: false })),
  },
}));
jest.mock('../../../answer/infrastructure/participantNameReader', () => ({
  participantNameReader: { listDisplayNames: jest.fn() },
}));
jest.mock('../../../review/infrastructure/dependencies', () => ({
  reviewViews: { buildDetail: jest.fn() },
}));
jest.mock('../../infrastructure/sqlInsightReviewRepository', () => ({
  sqlInsightReviewRepository: {
    getReview: jest.fn(),
    listQuestions: jest.fn(),
    listReviewsByStatus: jest.fn(),
    markClosed: jest.fn(),
    listReviewsManagedBy: jest.fn(),
    listQuestionsByReviews: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlParticipantListReader', () => ({
  sqlParticipantListReader: { listParticipants: jest.fn(), listParticipantsByReviews: jest.fn() },
}));
jest.mock('../../infrastructure/sqlSubmissionPresenceReader', () => ({
  sqlSubmissionPresenceReader: { listReviewIdsWithSubmissions: jest.fn() },
}));
jest.mock('../../infrastructure/sqlCrossPeriodThemeRepository', () => ({
  sqlCrossPeriodThemeRepository: {
    findThemes: jest.fn(async () => null),
    saveThemes: jest.fn(async () => undefined),
  },
}));
jest.mock('../../infrastructure/sqlInsightDataReader', () => ({
  sqlInsightDataReader: {
    loadReviewData: jest.fn(),
    loadReviewsData: jest.fn(),
    listSelfEvidence: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlPersonSummaryRepository', () => ({
  sqlPersonSummaryRepository: {
    findSummary: jest.fn(),
    listSummarizedAccountIds: jest.fn(),
    saveSummary: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlReviewThemeRepository', () => ({
  sqlReviewThemeRepository: {
    findThemes: jest.fn(async () => null),
    saveThemes: jest.fn(async () => undefined),
  },
}));
jest.mock('../../infrastructure/teamworkGraphTeamNameReader', () => ({
  teamworkGraphTeamNameReader: { listTeamNames: jest.fn() },
}));
jest.mock('../../infrastructure/jiraProjectMembershipReader', () => ({
  userProjectMembershipReader: { listProjects: jest.fn() },
  appProjectMembershipReader: { listProjects: jest.fn() },
}));
jest.mock('../../infrastructure/appRedactionNameReader', () => ({
  appRedactionNameReader: { listRedactionNames: jest.fn() },
}));
jest.mock('../../infrastructure/forgeSummaryJobQueue', () => ({
  forgeSummaryJobQueue: { enqueue: jest.fn() },
}));
jest.mock('../../../rovo/infrastructure/forgeLlmInsightsGateway', () => ({
  forgeLlmInsightsGateway: { summarizePerson: jest.fn(), detectThemes: jest.fn() },
}));

// People 1-3 report to `acc-boss`; person 4 does not.
const data = dataset(
  { n: 1, manager: 'acc-boss' },
  { n: 2, manager: 'acc-boss' },
  { n: 3, manager: 'acc-boss' },
  { n: 4, teamId: 't2' },
);
const keyFor = (n: number): string => sha256PersonKeyProvider.keyFor('r1', idOf(n));

const evidence = (answerId: string, title: string): Evidence => ({
  id: `ev-${title}`,
  answerId,
  type: 'JIRA',
  externalId: title,
  title,
  url: `https://site.example/${title}`,
  suggestedByRovo: false,
});

/** The view of a Closed review: no peer names (D-12). */
const detail: ReviewDetailView = {
  id: review.id,
  name: review.name,
  status: review.status,
  periodFrom: review.periodFrom,
  periodTo: review.periodTo,
  windowOpens: review.windowOpens,
  windowCloses: review.windowCloses,
  teamIds: review.teamIds,
  questions,
  people: [],
  peopleSummary: { users: 0, peerReviews: 0 },
  completion: {
    submitted: 0,
    expected: 0,
    submittedSelf: 0,
    expectedSelf: 0,
    submittedPeers: 0,
    expectedPeers: 0,
    percentage: null,
  },
};

type Handler = typeof getInsights;

const invoke = (handler: Handler, functionKey: string, payload: unknown): Promise<unknown> =>
  handler({
    call: { functionKey, payload: payload as Record<string, unknown> },
    context: {},
  } as Parameters<Handler>[0]);

const readCalls = [
  () => invoke(getInsights, 'getInsights', { reviewId: 'r1' }),
  () =>
    invoke(getPersonAnswers as Handler, 'getPersonAnswers', {
      reviewId: 'r1',
      personKey: keyFor(1),
    }),
  () => invoke(getReviewThemes as Handler, 'getReviewThemes', { reviewId: 'r1' }),
];
const close = (): Promise<unknown> =>
  invoke(closeReview as Handler, 'closeReview', { reviewId: 'r1' });

const actAs = (accountId: string, groups: readonly string[] = []): { accountId: string } => {
  jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockResolvedValue({ accountId, groups });
  return { accountId };
};
const asHr = (): { accountId: string } => actAs('acc-hr', ['hr-group']);
const asManager = (): { accountId: string } => actAs('acc-boss');

const actionCalls = (context: { accountId: string }): readonly (() => Promise<unknown>)[] => [
  () => getPersonSummaryAction({}, context),
  () => getPersonSummaryAction({ reviewId: 'r1', personKey: keyFor(1) }, context),
  () => getReviewThemesAction({}, context),
  () => getProjectSignalsAction({}, context),
  () => getTeamOverviewAction({}, context),
];

const PRIVATE = /acc-|asg-|ans-|reviewerId|accountId|assignmentId|answerId|peer-secret/;
const logged = (): string => JSON.stringify(jest.mocked(console.error).mock.calls);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  const reviews = jest.mocked(sqlInsightReviewRepository);
  reviews.getReview.mockResolvedValue(review);
  reviews.listQuestions.mockResolvedValue(questions);
  reviews.listReviewsByStatus.mockImplementation(async (status) =>
    status === 'CLOSED' ? [review] : [],
  );
  reviews.markClosed.mockResolvedValue(true);
  jest.mocked(sqlInsightDataReader.loadReviewData).mockResolvedValue(data);
  jest
    .mocked(sqlInsightDataReader.loadReviewsData)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data])));
  jest
    .mocked(sqlInsightReviewRepository.listQuestionsByReviews)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, questions])));
  jest
    .mocked(sqlParticipantListReader.listParticipantsByReviews)
    .mockImplementation(async (ids) => new Map(ids.map((id) => [id, data.participants])));
  jest
    .mocked(sqlSubmissionPresenceReader.listReviewIdsWithSubmissions)
    .mockImplementation(async (ids) => new Set(ids));
  jest
    .mocked(sqlInsightDataReader.listSelfEvidence)
    .mockResolvedValue([
      evidence('ans-asg-1-self-q1', 'self-item'),
      evidence('ans-asg-1-A-q1', 'peer-secret'),
    ]);
  jest.mocked(sqlPersonSummaryRepository.findSummary).mockResolvedValue(summary(1));
  jest.mocked(sqlPersonSummaryRepository.listSummarizedAccountIds).mockResolvedValue([]);
  jest.mocked(participantNameReader.listDisplayNames).mockResolvedValue(namesFor(12));
  jest.mocked(teamworkGraphTeamNameReader.listTeamNames).mockResolvedValue(teamNames);
  jest
    .mocked(userProjectMembershipReader.listProjects)
    .mockResolvedValue([project('ATL', [1, 2, 3, 4], 'Atlas')]);
  jest
    .mocked(forgeLlmInsightsGateway.detectThemes)
    .mockResolvedValue(
      '{"themes":[{"title":"Estimates","tone":"CONCERN","refs":["c1","c2","c3"]}]}',
    );
  jest.mocked(reviewViews.buildDetail).mockResolvedValue(detail);
  asHr();
});
afterEach(() => jest.restoreAllMocks());

describe('D-03 audit of the insight resolvers and Rovo actions', () => {
  it('returns no accountId, internal id or peer evidence', async () => {
    const context = asHr();
    for (const call of [...readCalls, ...actionCalls(context)]) {
      const result = await call();

      expect(result).toMatchObject({ ok: true });
      expect(findPeerAuthorLeak(result)).toBeUndefined();
      expect(JSON.stringify(result)).not.toMatch(PRIVATE);
    }
    expect(logged()).not.toMatch(PRIVATE);
  });

  it('sends the self evidence only in `selfEvidence`', async () => {
    const result = await readCalls[1]?.();
    const text = JSON.stringify(result);

    expect(text).toContain('self-item');
    expect(text.replace(/"selfEvidence":\[[^\]]*\]/g, '')).not.toContain('self-item');
  });

  it('logs and returns nothing from adapter errors that carry accountIds', async () => {
    const context = asHr();
    const failure = new Error('failed for acc-1 reviewed by acc-2');
    jest.mocked(sqlInsightReviewRepository.getReview).mockRejectedValue(failure);
    jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockRejectedValue(failure);

    for (const call of [...readCalls, close, ...actionCalls(context)]) {
      const result = await call();

      expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
      expect(JSON.stringify(result)).not.toMatch(PRIVATE);
    }
    expect(logged()).not.toMatch(PRIVATE);
  });

  it('keeps Insights when Teamwork Graph team names fail', async () => {
    jest.mocked(teamworkGraphTeamNameReader.listTeamNames).mockRejectedValue(new Error('acc-1'));

    for (const call of readCalls) expect(await call()).toMatchObject({ ok: true });
    expect(logged()).not.toMatch(PRIVATE);
  });
});

describe('permissions', () => {
  it.each([
    ['a participant', 'acc-1'],
    ['a manager of nobody here', 'acc-other-boss'],
  ])('rejects %s on every resolver and action', async (_who, accountId) => {
    const context = actAs(accountId);

    for (const call of [...readCalls, close, ...actionCalls(context)]) {
      expect(await call()).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    }
    expect(sqlInsightReviewRepository.markClosed).not.toHaveBeenCalled();
    expect(forgeLlmInsightsGateway.detectThemes).not.toHaveBeenCalled();
  });

  it('limits a manager to their team, without calibration', async () => {
    const context = asManager();
    const insights = await readCalls[0]?.();
    const choices = await getPersonSummaryAction({}, context);

    expect(insights).toMatchObject({ ok: true });
    expect(JSON.stringify(insights)).not.toContain('Person 4');
    expect(JSON.stringify(insights)).not.toContain('calibration');
    expect(JSON.stringify(choices)).toContain('Person 3');
    expect(JSON.stringify(choices)).not.toContain('Person 4');
    for (const personKey of [keyFor(4), 'invented']) {
      expect(
        await invoke(getPersonAnswers as Handler, 'getPersonAnswers', {
          reviewId: 'r1',
          personKey,
        }),
      ).toMatchObject({ ok: false, error: { code: 'NOT_FOUND' } });
    }
    expect(await close()).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
  });

  it('gives calibration to HR admin only', async () => {
    expect(await readCalls[0]?.()).toMatchObject({ value: { calibration: expect.anything() } });
  });

  it('takes the action actor from the context only', async () => {
    asHr();
    const calls = [
      getPersonSummaryAction({ accountId: 'acc-hr' }, undefined),
      getReviewThemesAction({}, { principal: {} }),
      // The groups read as the user belong to somebody else.
      getReviewThemesAction({}, { principal: { accountId: 'acc-1' } }),
    ];

    for (const result of await Promise.all(calls)) {
      expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    }
  });

  it('denies an action when the user cannot be read', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValue(new Error('no user'));

    expect(await getReviewThemesAction({}, { accountId: 'acc-hr' })).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });
});

describe('payloads', () => {
  it.each([undefined, {}, { reviewId: 7 }, { reviewId: '  ' }])(
    'rejects %p without reading the review',
    async (payload) => {
      for (const [name, handler] of [
        ['getInsights', getInsights],
        ['getPersonAnswers', getPersonAnswers],
        ['getReviewThemes', getReviewThemes],
        ['closeReview', closeReview],
      ] as const) {
        expect(await invoke(handler as Handler, name, payload)).toMatchObject({
          ok: false,
          error: { code: 'VALIDATION_ERROR' },
        });
      }
      expect(sqlInsightReviewRepository.getReview).not.toHaveBeenCalled();
    },
  );
});

describe('Rovo actions', () => {
  it('reads the stored summary and never generates one', async () => {
    const result = await getPersonSummaryAction({ personKey: keyFor(1) }, asHr());

    expect(result).toMatchObject({ ok: true, value: { summary: { strengths: 'Clear' } } });
    expect(forgeLlmInsightsGateway.summarizePerson).not.toHaveBeenCalled();
    expect(sqlPersonSummaryRepository.saveSummary).not.toHaveBeenCalled();
  });

  it('ignores invented identifiers and lists what the actor may see', async () => {
    const context = asManager();
    const people = await getPersonSummaryAction({ reviewId: 'x', personKey: keyFor(4) }, context);
    const reviews = await getReviewThemesAction({ reviewId: 'x' }, context);

    expect(people).toMatchObject({
      ok: true,
      value: { choices: [{ displayName: 'Person 1' }, {}, {}] },
    });
    expect(reviews).toEqual({
      ok: true,
      value: { choices: [{ reviewId: 'r1', reviewName: 'H2 review' }] },
    });
    expect(forgeLlmInsightsGateway.detectThemes).not.toHaveBeenCalled();
  });

  it('reads sample reviews like Insights: HR admin all, everyone else real only (D-07)', async () => {
    const sample = { ...review, isSample: true };
    jest
      .mocked(sqlInsightReviewRepository.listReviewsByStatus)
      .mockImplementation(async (status) => (status === 'CLOSED' ? [sample] : []));
    jest.mocked(sqlInsightReviewRepository.getReview).mockResolvedValue(sample);

    expect(await getReviewThemesAction({}, asHr())).toMatchObject({
      ok: true,
      value: { themes: [{ title: 'Estimates' }] },
    });
    expect(sqlInsightReviewRepository.listReviewsByStatus).toHaveBeenCalledWith('CLOSED', {
      kind: 'ALL',
    });
    jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockClear();
    await getPersonSummaryAction({}, asManager());
    expect(sqlInsightReviewRepository.listReviewsByStatus).toHaveBeenCalledWith('CLOSED', {
      kind: 'NONE',
    });
  });

  it('get-project-signals keeps the open-born sample out, as general Insights', async () => {
    const openBorn = {
      ...review,
      isSample: true,
      windowOpens: review.periodTo,
    };
    jest
      .mocked(sqlInsightReviewRepository.listReviewsByStatus)
      .mockImplementation(async (status) => (status === 'CLOSED' ? [openBorn] : []));
    jest.mocked(sqlInsightReviewRepository.getReview).mockResolvedValue(openBorn);

    expect(await getProjectSignalsAction({}, asHr())).toMatchObject({
      ok: true,
      value: { projects: [] },
    });
  });

  it('get-project-signals answers HR admin with names and words only', async () => {
    const result = await getProjectSignalsAction({}, asHr());

    expect(result).toMatchObject({
      ok: true,
      value: { projects: [{ projectName: 'Atlas', reviewsCompared: 1 }] },
    });
    if (!result.ok) throw new Error('Expected ok');
    expect(JSON.stringify(result.value)).not.toMatch(PRIVATE);
    expect(JSON.stringify(result.value)).not.toMatch(/value"|delta|peopleCount|Person \d/);
  });

  it('get-project-signals takes the actor from the context only', async () => {
    expect(await getProjectSignalsAction({ accountId: 'acc-hr' }, undefined)).toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
  });

  it('get-team-overview answers a manager for their team only', async () => {
    const other = await getTeamOverviewAction({ teamId: 't2' }, asManager());
    expect(other).toEqual({ ok: true, value: { choices: [{ teamId: 't1', teamName: 'Atlas' }] } });

    const result = await getTeamOverviewAction({}, asManager());

    expect(result).toMatchObject({ ok: true, value: { teamName: 'Atlas' } });
    if (!result.ok) throw new Error('Expected ok');
    expect(JSON.stringify(result.value)).not.toMatch(PRIVATE);
    expect(JSON.stringify(result.value)).not.toMatch(/t2|value"|delta|Average|Person \d/);
  });

  it('get-team-overview lets HR admin choose among the teams', async () => {
    const result = await getTeamOverviewAction({}, asHr());

    expect(result).toMatchObject({ ok: true, value: { choices: [{}, {}] } });
    expect(JSON.stringify(result)).not.toMatch(PRIVATE);
  });

  it('returns project signals with name and kind only', async () => {
    const result = await getReviewThemesAction({ reviewId: 'r1' }, asHr());

    expect(result).toMatchObject({ ok: true, value: { themes: [{ title: 'Estimates' }] } });
    if (!result.ok || !('projectSignals' in result.value)) throw new Error('Expected signals');
    expect(result.value.projectSignals).toEqual([{ projectName: 'Atlas', kind: 'NONE' }]);
    expect(Object.keys(result.value)).toEqual(['themes', 'projectSignals']);
    expect(JSON.stringify(result)).not.toMatch(/Person \d|overall|cells|peopleCount/);
  });
});

describe('closeReview resolver', () => {
  /** Open when it is closed, Closed when the summaries are queued. */
  beforeEach(() => {
    jest
      .mocked(sqlInsightReviewRepository.getReview)
      .mockReset()
      .mockResolvedValueOnce({ ...review, status: 'OPEN' })
      .mockResolvedValue(review);
  });

  it('closes, queues without calling the LLM and returns the detail', async () => {
    expect(await close()).toEqual({ ok: true, value: detail });
    const [jobs] = jest.mocked(forgeSummaryJobQueue.enqueue).mock.calls[0] ?? [];
    expect(jobs).toEqual([1, 2, 3, 4].map((n) => ({ reviewId: 'r1', personKey: keyFor(n) })));
    expect(forgeLlmInsightsGateway.summarizePerson).not.toHaveBeenCalled();
    expect(forgeLlmInsightsGateway.detectThemes).not.toHaveBeenCalled();
  });

  it('stays closed when queueing fails', async () => {
    jest.mocked(forgeSummaryJobQueue.enqueue).mockRejectedValueOnce(new Error('acc-1'));

    expect(await close()).toMatchObject({ ok: true });
    expect(sqlInsightReviewRepository.markClosed).toHaveBeenCalledTimes(1);
    expect(logged()).not.toMatch(PRIVATE);
  });

  it.each(['DRAFT', 'CLOSED'] as const)('rejects a %s review', async (status) => {
    jest
      .mocked(sqlInsightReviewRepository.getReview)
      .mockReset()
      .mockResolvedValue({
        ...review,
        status,
      });

    expect(await close()).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(forgeSummaryJobQueue.enqueue).not.toHaveBeenCalled();
  });
});
