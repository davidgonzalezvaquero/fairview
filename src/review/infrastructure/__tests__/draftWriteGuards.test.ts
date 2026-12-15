import { sqlAssignmentRepository } from '../../../assignment/infrastructure/sqlAssignmentRepository';
import { sqlParticipantRepository } from '../../../participant/infrastructure/sqlParticipantRepository';
import type { Assignment, Question, Review } from '../../../shared/types';
import { sqlReviewRepository } from '../sqlReviewRepository';

const mockCalls: { statement: string; params: unknown[] }[] = [];

jest.mock('@forge/sql', () => ({
  sql: {
    prepare: (statement: string) => ({
      bindParams: (...params: unknown[]) => {
        mockCalls.push({ statement, params });
        return { execute: async () => ({ rows: { affectedRows: 1 } }) };
      },
    }),
  },
}));

const review: Review = {
  id: 'review-1',
  name: 'Q1',
  status: 'DRAFT',
  periodFrom: '2027-01-01',
  periodTo: '2027-03-31',
  windowOpens: '2027-04-01',
  windowCloses: '2027-04-15',
  teamIds: ['team-1'],
  createdBy: 'acc-hr',
};
const question: Question = {
  id: 'q1',
  reviewId: 'review-1',
  order: 1,
  title: 'Execution',
  competency: 'Execution',
  scaleMin: 1,
  scaleMax: 5,
};
const assignment: Assignment = {
  id: 'as1',
  reviewId: 'review-1',
  revieweeId: 'acc-a',
  reviewerId: 'acc-a',
  type: 'SELF',
  status: 'NOT_STARTED',
};

const placeholders = (statement: string): number => statement.match(/\?/g)?.length ?? 0;

beforeEach(() => {
  mockCalls.length = 0;
});

/**
 * A save that races with Launch must change nothing: every Draft write carries the
 * status condition in SQL, and binds exactly one value per placeholder.
 */
describe('Draft writes are guarded in SQL', () => {
  it.each([
    ['assignments', () => sqlAssignmentRepository.replaceAssignments('review-1', [assignment])],
    [
      'participants',
      () =>
        sqlParticipantRepository.replaceParticipants('review-1', [
          { reviewId: 'review-1', accountId: 'acc-a', teamId: 'team-1' },
        ]),
    ],
    ['manager', () => sqlParticipantRepository.setManager('review-1', 'acc-a', 'acc-m')],
    ['questions', () => sqlReviewRepository.saveDraft(review, [question])],
  ])('%s', async (_name, write) => {
    await write();

    const guarded = mockCalls.filter(
      ({ statement }) => !statement.startsWith('INSERT INTO reviews'),
    );
    expect(guarded.length).toBeGreaterThan(0);
    for (const call of mockCalls) {
      expect(call.params).toHaveLength(placeholders(call.statement));
    }
    for (const call of guarded) {
      expect(call.statement).toContain("status <> 'DRAFT'");
      expect(call.params.at(-1)).toBe('review-1');
    }
  });

  it('keeps the stored fields of a review that is no longer a Draft', async () => {
    await sqlReviewRepository.saveDraft(review, [question]);

    const upsert = mockCalls.find(({ statement }) => statement.startsWith('INSERT INTO reviews'));
    expect(upsert?.statement).toContain("name = IF(status = 'DRAFT', VALUES(name), name)");
    expect(upsert?.statement).toContain(
      "team_ids = IF(status = 'DRAFT', VALUES(team_ids), team_ids)",
    );
  });

  it('removes a peer only from a Draft', async () => {
    await sqlAssignmentRepository.removePeer('as1');

    expect(mockCalls[0]?.statement).toContain("SELECT id FROM reviews WHERE status = 'DRAFT'");
    expect(mockCalls[0]?.params).toHaveLength(placeholders(mockCalls[0]?.statement ?? ''));
  });
});
