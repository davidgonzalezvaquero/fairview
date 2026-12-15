import type { CompetencyRepository } from '../../ports';
import { listCompetencies } from '../listCompetencies';

const repo = (names: readonly string[]): CompetencyRepository => ({
  listUsedCompetencies: async () => names,
});

describe('listCompetencies', () => {
  it('returns the template competencies in order when nothing is stored', async () => {
    await expect(listCompetencies({ competencies: repo([]) })).resolves.toEqual([
      'Execution',
      'Delivery',
      'Collaboration',
      'Communication',
      'Ownership',
    ]);
  });

  it('adds the stored ones alphabetically, deduplicated by key, template spelling first', async () => {
    const result = await listCompetencies({
      competencies: repo([
        'zeal',
        'EXECUTION',
        '  Team   work ',
        'team WORK',
        'Adaptability',
        '  ',
      ]),
    });
    expect(result).toEqual([
      'Execution',
      'Delivery',
      'Collaboration',
      'Communication',
      'Ownership',
      'Adaptability',
      'Team work',
      'zeal',
    ]);
  });
});
