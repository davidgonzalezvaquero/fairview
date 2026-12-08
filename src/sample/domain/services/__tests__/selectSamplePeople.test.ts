import { SAMPLE_MAX_PEOPLE } from '../../sampleConstants';
import { selectSamplePeople } from '../selectSamplePeople';

const team = (count: number): string[] =>
  Array.from({ length: count }, (_, index) => `acc-${String(index).padStart(2, '0')}`);

describe('selectSamplePeople', () => {
  it('keeps a small team and adds the loader when they are not a member', () => {
    expect([...selectSamplePeople(team(5), 'loader')].sort()).toEqual([...team(5), 'loader'].sort());
  });

  it('does not duplicate a loader who is in the team', () => {
    const people = selectSamplePeople(team(5), 'acc-02');
    expect(people).toHaveLength(5);
    expect(new Set(people).size).toBe(5);
  });

  it('cuts a big team to the cap, always keeping the loader, and is deterministic', () => {
    for (const actor of ['loader', 'acc-19', 'acc-00']) {
      const people = selectSamplePeople(team(20), actor);
      expect(people).toHaveLength(SAMPLE_MAX_PEOPLE);
      expect(people).toContain(actor);
      expect(selectSamplePeople([...team(20)].reverse(), actor)).toEqual(people);
    }
  });
});
