import { logClientError } from '../logClientError';

describe('logClientError', () => {
  const spy = jest.spyOn(console, 'error').mockImplementation(() => undefined);

  afterAll(() => spy.mockRestore());

  it('logs only the name of an Error', () => {
    const error = new TypeError('response body with details');

    logClientError('useReviews failed', error);

    expect(spy).toHaveBeenCalledWith('useReviews failed', 'TypeError');
  });

  it('logs a neutral name for anything that is not an Error', () => {
    logClientError('useReviews failed', { status: 500, body: 'details' });

    expect(spy).toHaveBeenCalledWith('useReviews failed', 'UnknownError');
  });
});
