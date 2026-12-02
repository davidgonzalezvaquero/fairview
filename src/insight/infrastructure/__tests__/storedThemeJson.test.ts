import { mapAll, parseJson, toCrossPeriodTheme, toDraft, toRefEntry } from '../storedThemeJson';

describe('storedThemeJson', () => {
  it('reads valid drafts, ref entries and comparison themes', () => {
    expect(mapAll(parseJson('[{"title":"A","tone":"CONCERN","refs":["c1"]}]'), toDraft)).toEqual([
      { title: 'A', tone: 'CONCERN', refs: ['c1'] },
    ]);
    expect(mapAll([['c1', 'acc-1']], toRefEntry)).toEqual([['c1', 'acc-1']]);
    expect(toCrossPeriodTheme({ title: 'A', tone: 'STRENGTH', trend: 'UP', extra: 1 })).toEqual({
      title: 'A',
      tone: 'STRENGTH',
      trend: 'UP',
    });
  });

  it('reads anything unexpected as absent', () => {
    expect(parseJson('{')).toBeUndefined();
    expect(mapAll({}, toDraft)).toBeNull();
    expect(mapAll([{ title: 'A', tone: 'RATING', refs: [] }], toDraft)).toBeNull();
    expect(mapAll([['c1']], toRefEntry)).toBeNull();
    expect(toCrossPeriodTheme({ title: 'A', tone: 'CONCERN', trend: 'SIDEWAYS' })).toBeNull();
  });
});
