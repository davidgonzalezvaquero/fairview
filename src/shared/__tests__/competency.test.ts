import { collapseCompetency, competencyKey } from '../competency';

describe('competency helpers', () => {
  it('collapses spaces', () => {
    expect(collapseCompetency('  Team   work \t')).toBe('Team work');
  });

  it('builds a case-insensitive key', () => {
    expect(competencyKey(' Team   WORK')).toBe('team work');
    expect(competencyKey('team work')).toBe(competencyKey('Team Work'));
  });

  it('gives an empty key to a blank name', () => {
    expect(competencyKey('   ')).toBe('');
  });
});
