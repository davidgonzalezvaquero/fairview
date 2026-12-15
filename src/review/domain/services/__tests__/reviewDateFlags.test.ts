import { reviewDateFlags } from '../reviewDateFlags';

const window = { windowOpens: '2027-01-01', windowCloses: '2027-01-31' };

describe('reviewDateFlags', () => {
  it('flags a Draft launched before the window opens', () => {
    const flags = reviewDateFlags({ status: 'DRAFT', ...window }, '2026-12-04T10:00:00.000Z');
    expect(flags).toEqual({ launchesEarly: true, closesEarly: false });
  });

  it('does not flag a Draft launched on the first day of the window', () => {
    const flags = reviewDateFlags({ status: 'DRAFT', ...window }, '2027-01-01T00:00:00.000Z');
    expect(flags.launchesEarly).toBe(false);
  });

  it('flags an Open review closed before the last day of the window', () => {
    expect(reviewDateFlags({ status: 'OPEN', ...window }, '2027-01-20T09:00:00.000Z')).toEqual({
      launchesEarly: false,
      closesEarly: true,
    });
    expect(
      reviewDateFlags({ status: 'OPEN', ...window }, '2027-01-30T23:00:00.000Z').closesEarly,
    ).toBe(true);
  });

  it('does not flag an Open review closed on the last day of the window', () => {
    expect(
      reviewDateFlags({ status: 'OPEN', ...window }, '2027-01-31T08:00:00.000Z').closesEarly,
    ).toBe(false);
  });

  it('does not flag an Open review past its last day, nor a Closed one', () => {
    expect(
      reviewDateFlags({ status: 'OPEN', ...window }, '2027-02-01T00:00:00.000Z').closesEarly,
    ).toBe(false);
    expect(
      reviewDateFlags({ status: 'CLOSED', ...window }, '2027-01-20T00:00:00.000Z').closesEarly,
    ).toBe(false);
  });
});
