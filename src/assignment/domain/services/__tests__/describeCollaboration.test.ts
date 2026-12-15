import { describeCollaboration } from '../describeCollaboration';

describe('describeCollaboration', () => {
  it('joins the four signals in order', () => {
    expect(
      describeCollaboration({
        accountId: 'b',
        workItemsShared: 14,
        commentsCrossed: 22,
        pagesCoedited: 3,
        goalsShared: 2,
      }),
    ).toBe('14 shared work items · 22 comments · 3 co-edited pages · 2 shared goals');
  });

  it('omits signals with value 0', () => {
    expect(
      describeCollaboration({
        accountId: 'b',
        workItemsShared: 0,
        commentsCrossed: 4,
        pagesCoedited: 0,
        goalsShared: 1,
      }),
    ).toBe('4 comments · 1 shared goal');
  });

  it('uses the singular for a count of 1', () => {
    expect(
      describeCollaboration({
        accountId: 'b',
        workItemsShared: 1,
        commentsCrossed: 1,
        pagesCoedited: 1,
        goalsShared: 1,
      }),
    ).toBe('1 shared work item · 1 comment · 1 co-edited page · 1 shared goal');
  });
});
