import { logError } from '../logError';

describe('logError', () => {
  afterEach(() => jest.restoreAllMocks());

  it('logs only the error name and code', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const error = Object.assign(new TypeError('failed for acc-peer'), {
      code: 'ER_DUP_ENTRY',
      accountId: 'acc-peer',
    });

    logError('save failed', error);

    expect(log).toHaveBeenCalledWith('save failed', 'TypeError ER_DUP_ENTRY');
  });

  it('ignores thrown values and codes that are not simple tokens', () => {
    const log = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    logError('save failed', { code: 'no row for 712020:acc-peer' });

    expect(log).toHaveBeenCalledWith('save failed', 'UnknownError');
  });
});
