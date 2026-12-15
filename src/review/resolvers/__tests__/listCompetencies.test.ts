import { guardHrAdmin } from '../../../identity/resolvers/guardHrAdmin';
import { err, ok } from '../../../shared/result';
import { sqlCompetencyRepository } from '../../infrastructure/sqlReviewRepository';
import { handler } from '../listCompetencies';

jest.mock('../../../identity/resolvers/guardHrAdmin', () => ({ guardHrAdmin: jest.fn() }));
jest.mock('../../infrastructure/sqlReviewRepository', () => ({
  sqlCompetencyRepository: { listUsedCompetencies: jest.fn() },
}));

const invoke = async (): Promise<unknown> =>
  handler({
    call: { functionKey: 'listCompetencies', payload: {} },
    context: {},
  } as Parameters<typeof handler>[0]);

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest.mocked(guardHrAdmin).mockResolvedValue(ok({ accountId: 'acc-hr', groups: [] }));
  jest.mocked(sqlCompetencyRepository.listUsedCompetencies).mockResolvedValue(['Adaptability']);
});
afterEach(() => jest.restoreAllMocks());

describe('listCompetencies resolver', () => {
  it('denies a non HR admin without reading', async () => {
    jest.mocked(guardHrAdmin).mockResolvedValue(err('FORBIDDEN', 'Only HR admins'));
    await expect(invoke()).resolves.toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(sqlCompetencyRepository.listUsedCompetencies).not.toHaveBeenCalled();
  });

  it('returns the suggestions to an HR admin', async () => {
    await expect(invoke()).resolves.toMatchObject({
      ok: true,
      value: expect.arrayContaining(['Execution', 'Adaptability']),
    });
  });

  it('returns INTERNAL_ERROR instead of throwing', async () => {
    jest.mocked(sqlCompetencyRepository.listUsedCompetencies).mockRejectedValue(new Error('db'));
    await expect(invoke()).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR' },
    });
    expect(console.error).toHaveBeenCalled();
  });
});
