import { ok } from '../../../shared/result';
import { jiraIdentityProvider } from '../../../identity/infrastructure/jiraIdentityProvider';
import { searchEvidence } from '../../domain/services/searchEvidence';
import { handler } from '../searchEvidence';

jest.mock('../../../shared/infrastructure/sql/migration', () => ({
  runMigrations: jest.fn(async () => undefined),
}));
jest.mock('../../../identity/infrastructure/jiraIdentityProvider', () => ({
  jiraIdentityProvider: { getCurrentIdentity: jest.fn() },
}));
jest.mock('../dependencies', () => ({ suggestEvidenceDependencies: { marker: 'deps' } }));
jest.mock('../../domain/services/searchEvidence', () => ({ searchEvidence: jest.fn() }));

const invoke = (payload: unknown): Promise<unknown> =>
  handler({
    call: { functionKey: 'searchEvidence', payload },
    context: {},
  } as Parameters<typeof handler>[0]);

const valid = { reviewId: 'r1', assignmentId: 'a1', questionId: 'q1', text: 'bridge' };

beforeEach(() => {
  jest.spyOn(console, 'error').mockImplementation(() => undefined);
  jest
    .mocked(jiraIdentityProvider.getCurrentIdentity)
    .mockResolvedValue({ accountId: 'acc-me', groups: [] });
  jest.mocked(searchEvidence).mockResolvedValue(ok({ items: [], total: 0, counts: {} }));
});
afterEach(() => jest.restoreAllMocks());

describe('searchEvidence resolver', () => {
  it('takes the actor from the session, never from the payload', async () => {
    await invoke({ ...valid, actorAccountId: 'acc-spoof' });
    expect(searchEvidence).toHaveBeenCalledWith(
      expect.objectContaining({ actorAccountId: 'acc-me', text: 'bridge' }),
      { marker: 'deps' },
    );
  });

  it.each([
    ['a numeric text', { ...valid, text: 5 }],
    ['a missing assignment', { ...valid, assignmentId: undefined }],
    ['types that are not a list', { ...valid, types: 'JIRA' }],
    [
      'more types than exist',
      { ...valid, types: ['JIRA', 'JIRA', 'JIRA', 'JIRA', 'JIRA', 'JIRA'] },
    ],
    ['an unknown type', { ...valid, types: ['LINK'] }],
    ['a negative offset', { ...valid, offset: -1 }],
    ['a fractional offset', { ...valid, offset: 1.5 }],
  ])('rejects %s without searching', async (_label, payload) => {
    await expect(invoke(payload)).resolves.toMatchObject({
      ok: false,
      error: { code: 'VALIDATION_ERROR' },
    });
    expect(searchEvidence).not.toHaveBeenCalled();
  });

  it('passes valid types and offset on', async () => {
    await invoke({ ...valid, types: ['LOOM', 'JIRA'], offset: 10 });
    expect(searchEvidence).toHaveBeenCalledWith(
      expect.objectContaining({ types: ['LOOM', 'JIRA'], offset: 10 }),
      expect.anything(),
    );
  });

  it('returns the identity failure and does not search', async () => {
    jest.mocked(jiraIdentityProvider.getCurrentIdentity).mockRejectedValue(new Error('x'));
    await expect(invoke(valid)).resolves.toMatchObject({ ok: false });
    expect(searchEvidence).not.toHaveBeenCalled();
  });

  it('does not throw and never logs the text when the use case throws', async () => {
    jest.mocked(searchEvidence).mockRejectedValue(new Error('boom'));
    await expect(invoke({ ...valid, text: 'confidential-term' })).resolves.toMatchObject({
      ok: false,
      error: { code: 'INTERNAL_ERROR', message: 'Unable to load evidence' },
    });
    expect(JSON.stringify(jest.mocked(console.error).mock.calls)).not.toContain(
      'confidential-term',
    );
  });
});
