import { formatClosedSampleNames, OPEN_SAMPLE_NAME } from '../formatSampleReviewName';

describe('formatSampleReviewName', () => {
  it('names a Closed review with the quarter of its period end, the label of Insights across reviews', () => {
    expect(
      formatClosedSampleNames([
        { periodFrom: '2026-09-09', periodTo: '2026-12-08' },
        { periodFrom: '2026-06-10', periodTo: '2026-09-08' },
      ]),
    ).toEqual(['Sample – Q4 2026', 'Sample – Q3 2026']);
  });

  it('uses the month range of both reviews when two periods end in the same quarter', () => {
    expect(
      formatClosedSampleNames([
        { periodFrom: '2026-10-02', periodTo: '2026-12-31' },
        { periodFrom: '2026-07-03', periodTo: '2026-10-01' },
        { periodFrom: '2026-04-03', periodTo: '2026-07-02' },
      ]),
    ).toEqual(['Sample – Oct–Dec 2026', 'Sample – Jul–Oct 2026', 'Sample – Q3 2026']);
  });

  it('names the Open review the same whatever the teams', () => {
    expect(OPEN_SAMPLE_NAME).toBe('Sample – In progress');
  });
});
