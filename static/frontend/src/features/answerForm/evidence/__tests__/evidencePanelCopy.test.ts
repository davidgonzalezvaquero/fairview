import {
  emptySearchMessage,
  filterLabel,
  filterOptions,
  searchCounter,
  searchPlaceholder,
} from '../evidencePanelCopy';

describe('evidence panel copy', () => {
  it('names whose work is searched', () => {
    expect(searchPlaceholder('Ana’s')).toBe('Search Ana’s work…');
    expect(searchPlaceholder('your')).toBe('Search your work…');
  });

  it('shows the typed text in the empty state', () => {
    expect(emptySearchMessage('Ana’s', 'bridge')).toBe(
      'Nothing in Ana’s work matches "bridge". You can add a link.',
    );
  });

  it('says what the filter is when only a type is chosen', () => {
    expect(emptySearchMessage('Ana’s', '  ', 'LOOM')).toBe(
      'Nothing in Ana’s work matches this filter. You can add a link.',
    );
  });

  it('counts what is shown', () => {
    expect(searchCounter(5, 18)).toBe('Showing 5 of 18');
  });

  it('labels each type for the filter', () => {
    expect([undefined, 'JIRA', 'CONFLUENCE', 'LOOM', 'BITBUCKET', 'GOAL'].map((t) =>
      filterLabel(t as never),
    )).toEqual(['All', 'Jira', 'Confluence', 'Loom', 'PRs', 'Goals']);
  });

  it('lists All, then only the types with items, plus the active one', () => {
    expect(filterOptions({ JIRA: 9, LOOM: 2, GOAL: 0 }, undefined)).toEqual([
      { type: undefined, label: 'All', count: 11 },
      { type: 'JIRA', label: 'Jira', count: 9 },
      { type: 'LOOM', label: 'Loom', count: 2 },
    ]);
    expect(filterOptions({ JIRA: 9 }, 'GOAL').map((o) => o.type)).toEqual([
      undefined,
      'JIRA',
      'GOAL',
    ]);
  });
});
