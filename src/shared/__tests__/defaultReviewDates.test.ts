import { defaultReviewDates } from '../defaultReviewDates';

/** Months are 0-based, and the time is the user's local one, as in the wizard. */
const on = (year: number, month: number, day: number) =>
  defaultReviewDates(new Date(year, month, day));

describe('defaultReviewDates', () => {
  it('reviews the last complete quarter and opens a two-week window today', () => {
    expect(on(2026, 11, 13)).toEqual({
      periodFrom: '2026-07-01',
      periodTo: '2026-09-30',
      windowOpens: '2026-12-13',
      windowCloses: '2026-12-27',
    });
  });

  it('goes back to the previous year during the first quarter', () => {
    expect(on(2027, 0, 1)).toMatchObject({ periodFrom: '2026-10-01', periodTo: '2026-12-31' });
  });

  it('does not count the running quarter as complete on its last day', () => {
    expect(on(2026, 8, 30)).toMatchObject({ periodFrom: '2026-04-01', periodTo: '2026-06-30' });
  });

  it('takes the quarter that has just ended on the first day of the next one', () => {
    expect(on(2027, 3, 1)).toMatchObject({ periodFrom: '2027-01-01', periodTo: '2027-03-31' });
  });

  it('closes the window in the next year when it starts at the end of December', () => {
    expect(on(2026, 11, 28)).toMatchObject({
      windowOpens: '2026-12-28',
      windowCloses: '2027-01-11',
    });
  });
});
