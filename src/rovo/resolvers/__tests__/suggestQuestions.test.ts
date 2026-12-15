import { guardHrAdmin } from '../../../identity/resolvers/guardHrAdmin';
import { sqlCompetencyRepository } from '../../../review/infrastructure/sqlReviewRepository';
import { err, ok } from '../../../shared/result';
import { forgeLlmAuthoringGateway } from '../../infrastructure/forgeLlmAuthoringGateway';
import { handler } from '../suggestQuestions';

jest.mock('../../../identity/resolvers/guardHrAdmin', () => ({ guardHrAdmin: jest.fn() }));
jest.mock('../../../review/infrastructure/sqlReviewRepository', () => ({
  sqlCompetencyRepository: { listUsedCompetencies: jest.fn() },
}));
jest.mock('../../infrastructure/forgeLlmAuthoringGateway', () => ({
  forgeLlmAuthoringGateway: { suggestQuestions: jest.fn() },
}));

const invoke = async (payload: unknown): Promise<unknown> =>
  handler({
    call: { functionKey: 'suggestQuestions', payload },
    context: {},
  } as Parameters<typeof handler>[0]);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(guardHrAdmin).mockResolvedValue(ok({ accountId: 'acc-hr', groups: [] }));
  jest.mocked(sqlCompetencyRepository.listUsedCompetencies).mockResolvedValue(['Adaptability']);
  jest
    .mocked(forgeLlmAuthoringGateway.suggestQuestions)
    .mockResolvedValue(
      JSON.stringify({ questions: [{ title: 'Q1', helpText: '', competency: 'adaptability' }] }),
    );
});
afterEach(() => jest.restoreAllMocks());

describe('suggestQuestions resolver', () => {
  it('denies a non HR admin without reading or calling the LLM', async () => {
    jest.mocked(guardHrAdmin).mockResolvedValue(err('FORBIDDEN', 'Only HR admins'));
    await expect(invoke({ brief: 'x', count: 5 })).resolves.toMatchObject({
      ok: false,
      error: { code: 'FORBIDDEN' },
    });
    expect(forgeLlmAuthoringGateway.suggestQuestions).not.toHaveBeenCalled();
    expect(sqlCompetencyRepository.listUsedCompetencies).not.toHaveBeenCalled();
  });

  it('returns suggestions to an HR admin', async () => {
    await expect(invoke({ brief: 'x', count: 5 })).resolves.toMatchObject({
      ok: true,
      value: [{ title: 'Q1', competency: 'Adaptability', isNewCompetency: false }],
    });
  });

  it('returns VALIDATION_ERROR for a bad request', async () => {
    await expect(invoke({ brief: '', count: 5 })).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
  });

  it('returns INTERNAL_ERROR without leaking the request text in logs', async () => {
    jest.mocked(forgeLlmAuthoringGateway.suggestQuestions).mockRejectedValue(new Error('boom'));
    await expect(invoke({ brief: 'secret brief', count: 5 })).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: expect.stringContaining('Rovo unavailable') },
    });
    expect(JSON.stringify(jest.mocked(console.error).mock.calls)).not.toContain('secret brief');
  });

  it('does not throw on a missing payload', async () => {
    await expect(invoke(undefined)).resolves.toMatchObject({ ok: false });
  });
});
