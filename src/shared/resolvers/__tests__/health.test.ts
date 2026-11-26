import { handler } from '../health';

type Handler = typeof handler;
type InvokeRequest = Parameters<Handler>[0];

const invoke = async (payload: { ping?: string }): Promise<unknown> =>
  handler({
    call: { functionKey: 'health', payload },
    context: {},
  } as InvokeRequest);

describe('health resolver', () => {
  it('returns ok and echoes ping without throwing', async () => {
    await expect(invoke({ ping: 'hello' })).resolves.toEqual({
      ok: true,
      value: { status: 'ok', pong: 'hello' },
    });
  });

  it('returns ok without pong when ping is absent', async () => {
    await expect(invoke({})).resolves.toEqual({ ok: true, value: { status: 'ok' } });
  });
});
