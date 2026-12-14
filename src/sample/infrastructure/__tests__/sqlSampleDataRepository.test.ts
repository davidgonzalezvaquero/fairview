import type { SampleDataSet } from '../../domain/ports';
import { INSERT_BATCH_SIZE, sqlSampleDataRepository } from '../sqlSampleDataRepository';

const mockStatements: string[] = [];
const mockBound: unknown[][] = [];
let mockCount = 0;
let mockRunning = 0;
let mockMaxRunning = 0;

jest.mock('@forge/sql', () => {
  const run = async (): Promise<{ rows: { total: number }[] }> => {
    mockRunning += 1;
    mockMaxRunning = Math.max(mockMaxRunning, mockRunning);
    await Promise.resolve();
    mockRunning -= 1;
    return { rows: [{ total: mockCount }] };
  };
  return {
    sql: {
      prepare: (statement: string) => {
        mockStatements.push(statement);
        return {
          bindParams: (...params: unknown[]) => {
            mockBound.push(params);
            return { execute: run };
          },
          execute: run,
        };
      },
    },
  };
});

beforeEach(() => {
  mockStatements.length = 0;
  mockBound.length = 0;
  mockCount = 0;
  mockRunning = 0;
  mockMaxRunning = 0;
});

const review = (id: string): SampleDataSet['reviews'][number] => ({
  id,
  name: 'Sample',
  status: 'CLOSED',
  periodFrom: '2026-09-01',
  periodTo: '2026-12-01',
  windowOpens: '2026-12-01',
  windowCloses: '2026-12-01',
  teamIds: ['t1'],
  createdBy: 'loader',
  isSample: true,
});

const emptySet: SampleDataSet = {
  reviews: [review('r1'), review('r2')],
  questions: [],
  participants: [],
  assignments: [],
  answers: [],
  evidence: [],
};

const deletes = (): string[] => mockStatements.filter((s) => s.startsWith('DELETE'));

describe('sqlSampleDataRepository', () => {
  it('removeAll runs the same 9 statements with 1 or 100 samples', async () => {
    mockCount = 1;
    await sqlSampleDataRepository.removeAll();
    expect(deletes()).toHaveLength(9);

    mockStatements.length = 0;
    mockCount = 100;
    const removed = await sqlSampleDataRepository.removeAll();
    expect(deletes()).toHaveLength(9);
    expect(removed).toBe(100);
  });

  it('removeAll deletes children first and reviews last, and skips when there are none', async () => {
    mockCount = 2;
    await sqlSampleDataRepository.removeAll();
    expect(deletes()[0]).toContain('DELETE FROM evidence');
    expect(deletes()[8]).toContain('DELETE FROM reviews');
    for (const statement of deletes()) expect(statement).toContain('is_sample = 1');

    mockStatements.length = 0;
    mockCount = 0;
    expect(await sqlSampleDataRepository.removeAll()).toBe(0);
    expect(deletes()).toHaveLength(0);
  });

  it('removeByIds does nothing with an empty list (no IN ())', async () => {
    await sqlSampleDataRepository.removeByIds([]);
    expect(mockStatements).toHaveLength(0);
  });

  it('removeByIds binds one placeholder per id and limits to samples', async () => {
    await sqlSampleDataRepository.removeByIds(['a', 'b']);
    expect(mockStatements).toHaveLength(9);
    for (const [index, statement] of mockStatements.entries()) {
      expect(statement).toContain('is_sample = 1 AND id IN (?, ?)');
      expect(statement).not.toContain('IN ()');
      expect(mockBound[index]).toHaveLength(statement.split('?').length - 1);
    }
    expect(mockBound[8]).toEqual(['a', 'b']);
  });

  it('removeByIds with the 5 reviews of a set repeats the 5 ids in every subquery, with no IN ()', async () => {
    const ids = ['c0', 'c1', 'c2', 'c3', 'open'];
    await sqlSampleDataRepository.removeByIds(ids);
    expect(mockStatements).toHaveLength(9);
    for (const [index, statement] of mockStatements.entries()) {
      expect(statement).toContain('IN (?, ?, ?, ?, ?)');
      expect(statement).not.toContain('IN ()');
      const bound = mockBound[index] ?? [];
      expect(bound).toHaveLength(statement.split('?').length - 1);
      expect(bound.length % ids.length).toBe(0);
      for (let offset = 0; offset < bound.length; offset += ids.length) {
        expect(bound.slice(offset, offset + ids.length)).toEqual(ids);
      }
    }
    expect(mockBound[8]).toEqual(ids);
  });

  it('insertSet writes the 5 reviews of a set in one batch and first', async () => {
    await sqlSampleDataRepository.insertSet({
      ...emptySet,
      reviews: ['r1', 'r2', 'r3', 'r4', 'r5'].map(review),
      questions: Array.from({ length: 25 }, (_, i) => ({
        id: `q${i}`,
        reviewId: 'r1',
        order: (i % 5) + 1,
        title: 't',
        competency: 'c',
        scaleMin: 1 as const,
        scaleMax: 5 as const,
      })),
    });
    expect(mockStatements).toHaveLength(2);
    expect(mockStatements[0]).toContain('INSERT INTO reviews');
    expect(mockStatements[0]!.split('(?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)')).toHaveLength(6);
    expect(mockStatements[1]).toContain('INSERT INTO questions');
  });

  it('insertSet writes reviews first and skips tables without rows', async () => {
    await sqlSampleDataRepository.insertSet(emptySet);
    expect(mockStatements).toHaveLength(1);
    expect(mockStatements[0]).toContain('INSERT INTO reviews');
    expect(mockStatements[0]).toContain('is_sample');
    expect(mockBound[0]?.filter((v) => v === 1)).toHaveLength(2);
  });

  it('insertSet groups rows in batches of INSERT_BATCH_SIZE, sequentially', async () => {
    const answers = Array.from({ length: INSERT_BATCH_SIZE * 2 + 5 }, (_, i) => ({
      id: `a${i}`,
      assignmentId: 'as',
      questionId: 'q',
      rating: 3 as const,
      updatedAt: '2026-12-01T00:00:00.000Z',
    }));
    await sqlSampleDataRepository.insertSet({ ...emptySet, answers });
    const inserts = mockStatements.filter((s) => s.startsWith('INSERT INTO answers'));
    expect(inserts).toHaveLength(3);
    expect(mockBound[1]).toHaveLength(INSERT_BATCH_SIZE * 6);
    expect(mockBound[3]).toHaveLength(5 * 6);
    expect(mockMaxRunning).toBe(1);
  });

  it('counts sample reviews with one query', async () => {
    mockCount = 4;
    expect(await sqlSampleDataRepository.countSampleReviews()).toBe(4);
    expect(mockStatements).toHaveLength(1);
  });
});
