import { sqlReviewCompletionRepository } from '../sqlReviewCompletionRepository';

const mockStatements: string[] = [];
const mockBindParams = jest.fn();

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => {
      mockStatements.push(statement);
      return {
        bindParams: (...params: unknown[]) => {
          mockBindParams(...params);
          return { execute: async () => ({ rows: [{ total: 2 }] }) };
        },
      };
    },
  },
}));

beforeEach(() => {
  mockStatements.length = 0;
});

describe('sqlReviewCompletionRepository', () => {
  it.each([
    ['all', () => sqlReviewCompletionRepository.countSubmitted('r1')],
    ['SELF', () => sqlReviewCompletionRepository.countSubmittedByType('r1', 'SELF')],
    ['PEER', () => sqlReviewCompletionRepository.countSubmittedByType('r1', 'PEER')],
  ])('counts only submitted, active assignments (%s)', async (type, run) => {
    await expect(run()).resolves.toBe(2);

    const [statement] = mockStatements;
    expect(statement).toContain("status = 'SUBMITTED'");
    expect(statement).toContain('removed_at IS NULL');
    expect(statement).not.toContain('answers');
    if (type !== 'all') {
      expect(statement).toContain(`type = '${type}'`);
    }
    expect(mockBindParams).toHaveBeenCalledWith('r1');
  });

  it('expects every active assignment regardless of status', async () => {
    await sqlReviewCompletionRepository.countExpected('r1');
    await sqlReviewCompletionRepository.countExpectedByType('r1', 'PEER');

    for (const statement of mockStatements) {
      expect(statement).toContain('removed_at IS NULL');
      expect(statement).not.toContain('SUBMITTED');
    }
    expect(mockStatements[1]).toContain("type = 'PEER'");
  });
});
