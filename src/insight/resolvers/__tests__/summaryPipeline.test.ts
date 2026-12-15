import type { AsyncEvent } from '@forge/events';
import { forgeLlmInsightsGateway } from '../../../rovo/infrastructure/forgeLlmInsightsGateway';
import {
  dataset,
  idOf,
  questions,
  review,
  summary,
} from '../../domain/services/__fixtures__/insightFakes';
import { appRedactionNameReader } from '../../infrastructure/appRedactionNameReader';
import { forgeSummaryJobQueue } from '../../infrastructure/forgeSummaryJobQueue';
import { appProjectMembershipReader } from '../../infrastructure/jiraProjectMembershipReader';
import { sha256PersonKeyProvider } from '../../infrastructure/sha256PersonKeyProvider';
import { sqlInsightDataReader } from '../../infrastructure/sqlInsightDataReader';
import { sqlInsightReviewRepository } from '../../infrastructure/sqlInsightReviewRepository';
import { sqlPersonSummaryRepository } from '../../infrastructure/sqlPersonSummaryRepository';
import type { Review } from '../../../shared/types';
import { handler as trigger } from '../closeReviewsTrigger';
import { handler as consumer } from '../summaryConsumer';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../answer/infrastructure/participantNameReader', () => ({
  participantNameReader: { listDisplayNames: jest.fn() },
}));
jest.mock('../../infrastructure/sqlInsightReviewRepository', () => ({
  sqlInsightReviewRepository: {
    getReview: jest.fn(),
    listQuestions: jest.fn(),
    listReviewsByStatus: jest.fn(),
    markClosed: jest.fn(),
    listReviewsManagedBy: jest.fn(),
  },
}));
jest.mock('../../infrastructure/sqlInsightDataReader', () => ({
  sqlInsightDataReader: { loadReviewData: jest.fn(), listSelfEvidence: jest.fn() },
}));
jest.mock('../../infrastructure/sqlPersonSummaryRepository', () => ({
  sqlPersonSummaryRepository: {
    findSummary: jest.fn(),
    listSummarizedAccountIds: jest.fn(),
    saveSummary: jest.fn(),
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
  forgeLlmInsightsGateway: {
    summarizePerson: jest.fn(),
    describeContext: jest.fn(),
    detectThemes: jest.fn(),
  },
}));

// Person 2 has 2 of 3 submitted peer reviews: not eligible.
const data = dataset({ n: 1 }, { n: 2, submittedPeers: 2 });
const keyFor = (n: number): string => sha256PersonKeyProvider.keyFor('r1', idOf(n));
const open = (id: string): Review => ({
  ...review,
  id,
  status: 'OPEN',
  windowCloses: '2020-01-01',
  closedAt: undefined,
});
const recent = { ...review, closedAt: new Date().toISOString() };
const llm = jest.mocked(forgeLlmInsightsGateway.summarizePerson);
const save = jest.mocked(sqlPersonSummaryRepository.saveSummary);
const logged = (): string => JSON.stringify(jest.mocked(console.error).mock.calls);

const event = (body: Record<string, unknown>, retryCount?: number): AsyncEvent => ({
  body,
  queueName: 'fairview-summaries',
  jobId: 'job-1',
  eventId: 'event-1',
  retryContext:
    retryCount === undefined ? undefined : { retryCount, retryReason: '', retryData: {} },
});
const job = { reviewId: 'r1', personKey: keyFor(1) };

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(sqlInsightReviewRepository.getReview).mockResolvedValue(recent);
  jest.mocked(sqlInsightReviewRepository.listQuestions).mockResolvedValue(questions);
  jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockResolvedValue([]);
  jest.mocked(sqlInsightReviewRepository.markClosed).mockResolvedValue(true);
  jest.mocked(sqlInsightDataReader.loadReviewData).mockResolvedValue(data);
  jest.mocked(sqlPersonSummaryRepository.findSummary).mockResolvedValue(null);
  jest.mocked(sqlPersonSummaryRepository.listSummarizedAccountIds).mockResolvedValue([]);
  jest.mocked(appRedactionNameReader.listRedactionNames).mockResolvedValue(['Lucia Perez']);
  jest.mocked(appProjectMembershipReader.listProjects).mockResolvedValue([]);
  jest.mocked(forgeSummaryJobQueue.enqueue).mockResolvedValue(undefined);
  llm.mockResolvedValue('{"strengths":"Clear","whereToGrow":"Estimates"}');
});
afterEach(() => jest.restoreAllMocks());

describe('closeReviewsTrigger', () => {
  const withReviews = (): void => {
    jest
      .mocked(sqlInsightReviewRepository.listReviewsByStatus)
      .mockImplementation(async (status) =>
        status === 'OPEN' ? [open('r0'), open('r1')] : [recent],
      );
    jest
      .mocked(sqlInsightReviewRepository.getReview)
      .mockImplementation(async (id) => (id === 'r1' ? recent : open(id)));
  };

  it('keeps going after a failure and queues only ids, without calling the LLM', async () => {
    withReviews();
    jest
      .mocked(sqlInsightReviewRepository.markClosed)
      .mockRejectedValueOnce(new Error('failed for acc-1'));
    jest
      .mocked(sqlInsightReviewRepository.getReview)
      .mockResolvedValueOnce(open('r0'))
      .mockResolvedValueOnce(open('r1'));

    expect(await trigger()).toEqual({ statusCode: 500 });
    expect(sqlInsightReviewRepository.markClosed).toHaveBeenCalledTimes(2);
    expect(forgeSummaryJobQueue.enqueue).toHaveBeenCalledWith([job]);
    expect(llm).not.toHaveBeenCalled();
    expect(logged()).not.toMatch(/acc-/);
  });

  it('sweeps the reviews closed in the last 24 hours', async () => {
    jest
      .mocked(sqlInsightReviewRepository.listReviewsByStatus)
      .mockImplementation(async (status) =>
        status === 'OPEN'
          ? []
          : [recent, { ...review, id: 'old', closedAt: '2020-01-01T00:00:00.000Z' }],
      );

    expect(await trigger()).toEqual({ statusCode: 204 });
    expect(forgeSummaryJobQueue.enqueue).toHaveBeenCalledTimes(1);
    expect(sqlInsightDataReader.loadReviewData).toHaveBeenCalledWith('r1');
  });

  it('reports a queue failure without leaking the cause', async () => {
    jest.mocked(sqlInsightReviewRepository.listReviewsByStatus).mockResolvedValue([recent]);
    jest.mocked(forgeSummaryJobQueue.enqueue).mockRejectedValue(new Error('acc-1'));

    expect(await trigger()).toEqual({ statusCode: 500 });
    expect(logged()).not.toMatch(/acc-/);
  });
});

describe('summaryConsumer', () => {
  it('saves one summary, sending no names, ids or ratings to the LLM', async () => {
    await consumer(event(job));

    expect(save).toHaveBeenCalledTimes(1);
    expect(JSON.stringify(llm.mock.calls)).not.toMatch(/Lucia|acc-|asg-|ans-|rating/);
  });

  it.each([
    ['an incomplete body', { reviewId: 'r1' }],
    ['a wrong type', { reviewId: 'r1', personKey: 3 }],
    ['an unknown person', { reviewId: 'r1', personKey: 'invented' }],
    ['a person who is not eligible', { reviewId: 'r1', personKey: keyFor(2) }],
  ])('ends without retry on %s', async (_case, body) => {
    await expect(consumer(event(body))).resolves.toBeUndefined();

    expect(llm).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it('is idempotent', async () => {
    jest.mocked(sqlPersonSummaryRepository.findSummary).mockResolvedValue(summary(1));

    await expect(consumer(event(job))).resolves.toBeUndefined();
    expect(llm).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
  });

  it.each([
    ['incomplete names', () => Promise.resolve([''])],
    ['a failing name reader', () => Promise.reject(new Error('acc-1'))],
  ])('asks for a retry without calling the LLM on %s', async (_case, names) => {
    jest.mocked(appRedactionNameReader.listRedactionNames).mockImplementation(names);

    await expect(consumer(event(job))).rejects.toThrow('Summary not generated, retry requested');
    expect(llm).not.toHaveBeenCalled();
    expect(save).not.toHaveBeenCalled();
    expect(logged()).not.toMatch(/acc-/);
  });

  it.each([
    ['the LLM fails', () => Promise.reject(new Error('Peer comment'))],
    ['the guardrail rejects', () => Promise.resolve('{"strengths":"4/5"}')],
  ])('saves nothing when %s', async (_case, answer) => {
    llm.mockImplementation(answer);

    await expect(consumer(event(job, 1))).rejects.toThrow('retry requested');
    expect(save).not.toHaveBeenCalled();
  });

  it('stops after two retries', async () => {
    llm.mockRejectedValue(new Error('down'));

    await expect(consumer(event(job, 2))).resolves.toBeUndefined();
    expect(save).not.toHaveBeenCalled();
    expect(logged()).not.toMatch(/acc-|r1/);
  });
});
