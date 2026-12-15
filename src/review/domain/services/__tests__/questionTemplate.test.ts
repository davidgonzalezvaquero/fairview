import { QUESTION_TEMPLATE } from '../../entities';

describe('question template (D-09)', () => {
  it('offers the five confirmed competencies, each with its own title and help text', () => {
    expect(QUESTION_TEMPLATE.map((question) => question.competency)).toEqual([
      'Execution',
      'Delivery',
      'Collaboration',
      'Communication',
      'Ownership',
    ]);
    for (const question of QUESTION_TEMPLATE) {
      expect(question.title.length).toBeGreaterThan(0);
      expect(question.title).not.toBe(question.competency);
      expect(question.helpText?.length).toBeGreaterThan(0);
    }
  });
});
