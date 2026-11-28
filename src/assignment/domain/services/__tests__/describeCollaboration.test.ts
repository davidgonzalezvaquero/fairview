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
    ).toBe('4 comments · 1 shared goals');
  });
});
