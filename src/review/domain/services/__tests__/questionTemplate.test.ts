import { QUESTION_TEMPLATE } from '../../entities';

describe('question template (D-09)', () => {
  it('offers the five confirmed competencies, all filled in', () => {
    const names = ['Execution', 'Delivery', 'Collaboration', 'Communication', 'Ownership'];

    expect(QUESTION_TEMPLATE).toEqual(names.map((name) => ({ title: name, competency: name })));
  });
});
