import type { Question } from '../../entities';
import { groupQuestionsByCompetency } from '../groupQuestionsByCompetency';

const question = (id: string, order: number, competency: string): Question => ({
  id,
  reviewId: 'r1',
  order,
  title: `Title ${id}`,
  competency,
  scaleMin: 1,
  scaleMax: 5,
});

describe('groupQuestionsByCompetency', () => {
  it('groups by normalized key, ordered by the first question, named after it', () => {
    const groups = groupQuestionsByCompetency([
      question('c', 3, 'delivery'),
      question('b', 2, 'Team   work'),
      question('a', 1, ' Delivery '),
    ]);
    expect(groups.map((group) => [group.key, group.competency])).toEqual([
      ['delivery', 'Delivery'],
      ['team work', 'Team work'],
    ]);
    expect([...(groups[0]?.questionIds ?? [])]).toEqual(['a', 'c']);
  });
});
