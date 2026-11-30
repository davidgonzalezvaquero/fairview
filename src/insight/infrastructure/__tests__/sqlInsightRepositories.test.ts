import { sqlInsightDataReader } from '../sqlInsightDataReader';
import { sqlInsightReviewRepository } from '../sqlInsightReviewRepository';
import { sqlPersonSummaryRepository } from '../sqlPersonSummaryRepository';

const mockStatements: string[] = [];
const mockBindParams = jest.fn();
const mockRows = jest.fn<unknown, [string]>();

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => {
      mockStatements.push(statement);
      return {
        bindParams: (...params: unknown[]) => {
          mockBindParams(...params);
          return { execute: async () => ({ rows: mockRows(statement) }) };
        },
      };
    },
  },
}));

beforeEach(() => {
  mockStatements.length = 0;
  mockRows.mockReturnValue([]);
});

describe('sqlInsightReviewRepository', () => {
  it.each([
    [1, true],
    [0, false],
  ])('closes only an OPEN review (%i rows affected)', async (affectedRows, closed) => {
    mockRows.mockReturnValue({ affectedRows });

    await expect(sqlInsightReviewRepository.markClosed('r1', 'now')).resolves.toBe(closed);

    expect(mockStatements[0]).toContain("status = 'OPEN'");
    expect(mockBindParams).toHaveBeenCalledWith('now', 'r1');
  });
});

describe('sqlInsightDataReader', () => {
  it('reads only submitted, active answers and never evidence items', async () => {
    mockRows.mockImplementation((statement) => {
      if (statement.includes('DISTINCT e.answer_id')) return [{ answer_id: 'answer-1' }];
      if (statement.includes('FROM answers a')) {
        return ['answer-1', 'answer-2'].map((id) => ({
          id,
          assignment_id: 'as-1',
          question_id: 'q1',
          rating: 4,
          comment: null,
          updated_at: 'now',
        }));
      }
      return [];
    });

    const data = await sqlInsightDataReader.loadReviewData('r1');

    expect(data.answers.map((answer) => answer.hasEvidence)).toEqual([true, false]);
    const joined = mockStatements.filter((statement) => statement.includes('answers a'));
    expect(joined).toHaveLength(2);
    for (const statement of joined) {
      expect(statement).toContain("s.status = 'SUBMITTED'");
      expect(statement).toContain('s.removed_at IS NULL');
    }
    expect(mockStatements.join(' ')).not.toMatch(/url|title|external_id|\bIN \(/);
  });

  it('only counts the evidence of submitted, active peer reviews', async () => {
    mockRows.mockReturnValue([{ items: '4' }]);

    await expect(sqlInsightDataReader.countPeerEvidenceItems('r1', 'person')).resolves.toBe(4);

    expect(mockStatements).toHaveLength(1);
    expect(mockStatements[0]).toContain('SELECT COUNT(*) AS items FROM evidence');
    expect(mockStatements[0]).toContain("s.type = 'PEER' AND s.status = 'SUBMITTED'");
    expect(mockStatements[0]).toContain('s.removed_at IS NULL');
    expect(mockStatements[0]).not.toMatch(/url|title|external_id|reviewer_id|;/);
    expect(mockBindParams).toHaveBeenCalledWith('r1', 'person');
  });

  it('asks for no evidence without a submitted self-review', async () => {
    await expect(sqlInsightDataReader.listSelfEvidence('r1', 'person')).resolves.toEqual([]);

    expect(mockStatements).toHaveLength(1);
    expect(mockStatements[0]).toContain("type = 'SELF' AND status = 'SUBMITTED'");
  });

  it('skips the evidence query when the self-review has no answers', async () => {
    mockRows.mockImplementation((statement) =>
      statement.includes('FROM assignments') ? [{ id: 'self-1' }] : [],
    );

    await expect(sqlInsightDataReader.listSelfEvidence('r1', 'person')).resolves.toEqual([]);

    expect(mockStatements.join(' ')).not.toContain('FROM evidence');
  });

  it('queries only the answers of the self assignment', async () => {
    mockRows.mockImplementation((statement) => {
      if (statement.includes('FROM assignments')) return [{ id: 'self-1' }];
      if (statement.includes('FROM answers')) return [{ id: 'self-answer' }];
      return [];
    });

    await sqlInsightDataReader.listSelfEvidence('r1', 'person');

    expect(mockBindParams.mock.calls).toEqual([['r1', 'person'], ['self-1'], ['self-answer']]);
  });
});

describe('sqlPersonSummaryRepository', () => {
  it('never overwrites a stored summary', async () => {
    await sqlPersonSummaryRepository.saveSummary({
      reviewId: 'r1',
      accountId: 'person',
      strengths: 's',
      whereToGrow: 'g',
      context: '',
      generatedAt: 'now',
    });

    expect(mockStatements[0]).toContain('ON DUPLICATE KEY UPDATE review_id = review_id');
    expect(mockBindParams).toHaveBeenCalledWith('r1', 'person', 's', 'g', '', 'now');
  });

  it('returns null without a stored summary', async () => {
    await expect(sqlPersonSummaryRepository.findSummary('r1', 'person')).resolves.toBeNull();
  });
});
