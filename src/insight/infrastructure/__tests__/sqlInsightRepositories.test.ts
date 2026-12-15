import { listQuestionsByReviews } from '../../../review/infrastructure/sqlReviewRepository';
import { listParticipantsByReviews } from '../sqlParticipantListReader';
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

describe('batch reads for the general insights (one query per table, never per review)', () => {
  it('reads participants of every review in one query with IN', async () => {
    mockRows.mockReturnValue([
      { review_id: 'r1', account_id: 'a', team_id: 't', manager_account_id: '' },
      { review_id: 'r2', account_id: 'b', team_id: 't', manager_account_id: 'boss' },
    ]);

    const result = await listParticipantsByReviews(['r1', 'r2', 'r3', 'r1']);

    expect(mockStatements).toHaveLength(1);
    expect(mockStatements[0]).toContain('review_id IN (?, ?, ?)');
    expect(mockBindParams).toHaveBeenCalledWith('r1', 'r2', 'r3');
    expect(result.get('r1')).toEqual([
      { reviewId: 'r1', accountId: 'a', teamId: 't', managerAccountId: undefined },
    ]);
    expect(result.get('r2')?.[0]?.managerAccountId).toBe('boss');
    expect(result.get('r3')).toEqual([]);
  });

  it('runs no query for no reviews', async () => {
    await expect(listParticipantsByReviews([])).resolves.toEqual(new Map());
    await expect(sqlInsightDataReader.loadReviewsData([])).resolves.toEqual(new Map());
    await expect(listQuestionsByReviews([])).resolves.toEqual(new Map());
    expect(mockStatements).toHaveLength(0);
  });

  it('reads the questions of every review in one ordered query', async () => {
    mockRows.mockReturnValue([
      {
        id: 'q1',
        review_id: 'r1',
        order_index: 1,
        title: 't',
        help_text: null,
        competency: 'c',
        scale_min: 1,
        scale_max: 5,
      },
      {
        id: 'q2',
        review_id: 'r2',
        order_index: 1,
        title: 't',
        help_text: null,
        competency: 'c',
        scale_min: 1,
        scale_max: 5,
      },
    ]);

    const result = await listQuestionsByReviews(['r1', 'r2']);

    expect(mockStatements).toHaveLength(1);
    expect(mockStatements[0]).toContain('review_id IN (?, ?)');
    expect(mockStatements[0]).toContain('ORDER BY review_id ASC, order_index ASC');
    expect(result.get('r1')?.map((q) => q.id)).toEqual(['q1']);
    expect(result.get('r2')?.map((q) => q.id)).toEqual(['q2']);
  });

  it('loads the data of every review with 4 queries, grouped by review, and never evidence items', async () => {
    mockRows.mockImplementation((statement) => {
      if (statement.includes('FROM participants')) {
        return [{ review_id: 'r1', account_id: 'a', team_id: 't', manager_account_id: '' }];
      }
      if (statement.includes('GROUP BY e.answer_id')) return [{ answer_id: 'ans-1' }];
      if (statement.includes('FROM answers a')) {
        return [
          {
            id: 'ans-1',
            assignment_id: 'as-1',
            question_id: 'q1',
            rating: 4,
            comment: null,
            updated_at: 'now',
            review_id: 'r1',
          },
          {
            id: 'ans-2',
            assignment_id: 'as-2',
            question_id: 'q1',
            rating: 3,
            comment: null,
            updated_at: 'now',
            review_id: 'r2',
          },
        ];
      }
      if (statement.includes('FROM assignments')) {
        return [
          {
            id: 'as-1',
            review_id: 'r1',
            reviewee_id: 'a',
            reviewer_id: 'a',
            type: 'SELF',
            peer_label: null,
            status: 'SUBMITTED',
          },
        ];
      }
      return [];
    });

    const data = await sqlInsightDataReader.loadReviewsData(['r1', 'r2']);

    expect(mockStatements).toHaveLength(4);
    for (const statement of mockStatements) expect(statement).toContain('IN (?, ?)');
    expect(mockStatements.join(' ')).not.toMatch(/url|title|external_id/);
    expect(data.get('r1')?.answers.map((a) => [a.id, a.hasEvidence])).toEqual([['ans-1', true]]);
    expect(data.get('r2')?.answers.map((a) => [a.id, a.hasEvidence])).toEqual([['ans-2', false]]);
    expect(data.get('r1')?.assignments).toHaveLength(1);
    expect(data.get('r2')?.assignments).toEqual([]);
    expect(data.get('r2')?.participants).toEqual([]);
  });
});
