import { sendWithRetry } from '../retryTeamworkGraph';

const reply = (body: unknown): { json: () => Promise<unknown> } => ({ json: async () => body });
const denied = reply({ errors: [{ message: 'User is not permitted to query this organization' }] });
const success = reply({ data: { ok: true } });

describe('sendWithRetry', () => {
  it('retries the intermittent organization error until it succeeds', async () => {
    const send = jest.fn().mockResolvedValueOnce(denied).mockResolvedValue(success);

    await expect(sendWithRetry(send, [0, 0])).resolves.toMatchObject({
      body: { data: { ok: true } },
    });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('gives up after the last delay and returns the error body', async () => {
    const send = jest.fn().mockResolvedValue(denied);

    const { body } = await sendWithRetry(send, [0, 0]);

    expect(send).toHaveBeenCalledTimes(3);
    expect(body).toHaveProperty('errors');
  });

  it('retries a Teamwork Graph 503 until it succeeds', async () => {
    const unavailable = reply({
      errors: [
        { message: 'x', extensions: { errorType: 'DataFetchingException', statusCode: 503 } },
      ],
    });
    const send = jest.fn().mockResolvedValueOnce(unavailable).mockResolvedValue(success);

    await expect(sendWithRetry(send, [0, 0])).resolves.toMatchObject({
      body: { data: { ok: true } },
    });
    expect(send).toHaveBeenCalledTimes(2);
  });

  it('retries a rate limit only once', async () => {
    const limited = reply({
      errors: [{ message: 'x', extensions: { errorType: 'RATE_LIMIT_EXCEEDED' } }],
    });
    const send = jest.fn().mockResolvedValue(limited);

    const { body } = await sendWithRetry(send, [0, 0, 0], 0);

    expect(send).toHaveBeenCalledTimes(2);
    expect(body).toHaveProperty('errors');
  });

  it('does not retry other errors', async () => {
    const send = jest.fn().mockResolvedValue(reply({ errors: [{ message: 'Bad query' }] }));

    await sendWithRetry(send, [0, 0]);

    expect(send).toHaveBeenCalledTimes(1);
  });

  it('treats a body that is not JSON as empty', async () => {
    const send = jest.fn().mockResolvedValue({
      json: async () => {
        throw new SyntaxError('not json');
      },
    });

    await expect(sendWithRetry(send, [0])).resolves.toMatchObject({ body: {} });
  });
});
