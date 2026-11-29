import type { EvidenceSelectionInput } from '../../domain/entities';
import { forgeLlmRovoGateway } from '../forgeLlmRovoGateway';

const mockChat = jest.fn();

jest.mock('@forge/llm', () => ({ chat: (...args: unknown[]) => mockChat(...args) }));

const input: EvidenceSelectionInput = {
  question: { title: 'Delivery?', competency: 'Delivery' },
  candidates: [{ ref: 'e1', type: 'JIRA', title: 'Ship it' }],
  maxItems: 5,
};

const reply = (content: unknown) => ({
  choices: [{ finish_reason: 'stop', message: { role: 'assistant', content } }],
});

beforeEach(() => mockChat.mockReset());

it('sends only the contract fields', async () => {
  mockChat.mockResolvedValue(reply('{"refs":["e1"]}'));
  const leaky = {
    ...input,
    accountId: 'secret',
    candidates: [{ ref: 'e1', type: 'JIRA' as const, title: 'Ship it', url: 'https://secret' }],
  };

  await forgeLlmRovoGateway.suggestEvidence(leaky);

  const prompt = mockChat.mock.calls[0]?.[0];
  expect(prompt).toMatchObject({ model: 'claude-haiku-5-5', max_completion_tokens: 600 });
  expect(JSON.stringify(prompt)).not.toContain('secret');
});

it.each([
  ['{"refs":["e1"]}'],
  ['```json\n{"refs":["e1"]}\n```'],
  [[{ type: 'text', text: '{"refs":["e1"]}' }]],
])('returns clean JSON text for %j', async (content) => {
  mockChat.mockResolvedValue(reply(content));

  await expect(forgeLlmRovoGateway.suggestEvidence(input)).resolves.toBe('{"refs":["e1"]}');
});

it('throws when there is no content', async () => {
  mockChat.mockResolvedValue({ choices: [] });

  await expect(forgeLlmRovoGateway.suggestEvidence(input)).rejects.toThrow('no content');
});
