import type { Evidence } from '../../domain/entities';
import { sqlEvidenceRepository } from '../sqlEvidenceRepository';

const mockExecute = jest.fn();
const mockCalls: { statement: string; params: unknown[] }[] = [];

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => ({
      bindParams: (...params: unknown[]) => {
        mockCalls.push({ statement, params });
        return { execute: mockExecute };
      },
    }),
  },
}));

const evidence: Evidence = {
  id: 'e1',
  answerId: 'a1',
  type: 'JIRA',
  externalId: 'FV-1',
  title: 'Ship it',
  url: 'https://example.atlassian.net/browse/FV-1',
  suggestedByRovo: true,
};

const link: Evidence = {
  id: 'e2',
  answerId: 'a1',
  type: 'LINK',
  title: 'https://example.com',
  url: 'https://example.com',
  suggestedByRovo: false,
};

const toRow = (item: Evidence, suggested: number): Record<string, unknown> => ({
  id: item.id,
  answer_id: item.answerId,
  type: item.type,
  external_id: item.externalId ?? null,
  title: item.title,
  url: item.url,
  suggested_by_rovo: suggested,
});

beforeEach(() => {
  mockCalls.length = 0;
  mockExecute.mockReset().mockResolvedValue({ rows: [] });
});

describe('sqlEvidenceRepository.listByAnswerIds', () => {
  it('does not query for an empty list', async () => {
    await expect(sqlEvidenceRepository.listByAnswerIds([])).resolves.toEqual([]);
    expect(mockCalls).toHaveLength(0);
  });

  it('binds one placeholder per answer and maps the rows', async () => {
    mockExecute.mockResolvedValueOnce({ rows: [toRow(evidence, 1), toRow(link, 0)] });

    const rows = await sqlEvidenceRepository.listByAnswerIds(['a1', 'a2']);

    expect(mockCalls[0]?.statement).toContain('IN (?, ?)');
    expect(mockCalls[0]?.params).toEqual(['a1', 'a2']);
    expect(rows).toEqual([evidence, { ...link, externalId: undefined }]);
  });
});

describe('sqlEvidenceRepository.replaceForAnswer', () => {
  it('clears the answer first, then inserts one statement per item', async () => {
    await sqlEvidenceRepository.replaceForAnswer('a1', [evidence, link]);

    expect(mockCalls).toHaveLength(3);
    expect(mockCalls[0]?.statement).toMatch(/^DELETE FROM evidence/);
    expect(mockCalls[0]?.params).toEqual(['a1']);
    expect(mockCalls[1]?.statement).toContain('INSERT INTO evidence');
    expect(mockCalls[1]?.params).toEqual([
      'e1',
      'a1',
      'JIRA',
      'FV-1',
      evidence.title,
      evidence.url,
      true,
    ]);
    expect(mockCalls[2]?.params).toEqual(['e2', 'a1', 'LINK', null, link.title, link.url, false]);
  });

  it('inserts nothing when the list is empty', async () => {
    await sqlEvidenceRepository.replaceForAnswer('a1', []);

    expect(mockCalls).toHaveLength(1);
    expect(mockCalls[0]?.params).toEqual(['a1']);
  });

  it('writes under the given answer, not the one carried by the item', async () => {
    await sqlEvidenceRepository.replaceForAnswer('a9', [evidence]);

    expect(mockCalls[1]?.params[1]).toBe('a9');
  });

  it('does not insert when the first statement fails', async () => {
    mockExecute.mockRejectedValueOnce(new Error('boom'));

    await expect(sqlEvidenceRepository.replaceForAnswer('a1', [evidence])).rejects.toThrow('boom');
    expect(mockCalls).toHaveLength(1);
  });
});
