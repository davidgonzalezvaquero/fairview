import type { EvidenceSuggestionView } from '@shared/types';
import {
  buildRows,
  buildSearchRows,
  findSourcedTwin,
  loomVideoId,
  renameEvidence,
  rowKey,
  sharesUrl,
} from '../matchEvidence';
import type { SelectedEvidence } from '../types';

const item = (url: string, overrides: Partial<SelectedEvidence> = {}): SelectedEvidence => ({
  type: 'LINK',
  title: url,
  url,
  suggestedByRovo: false,
  ...overrides,
});

describe('sharesUrl', () => {
  it('is true for the same URL', () => {
    expect(sharesUrl(item('a'), item('a'))).toBe(true);
  });

  it('is false for different URLs', () => {
    expect(sharesUrl(item('a'), item('b'))).toBe(false);
  });

  it('matches through a previous URL, in either direction', () => {
    const renamed = item('new', { previousUrls: ['old'] });
    expect(sharesUrl(renamed, item('old'))).toBe(true);
    expect(sharesUrl(item('old'), renamed)).toBe(true);
  });
});

describe('rowKey', () => {
  it('is the URL for an item that was never renamed', () => {
    expect(rowKey(item('a'))).toBe('a');
    expect(rowKey(item('a', { previousUrls: [] }))).toBe('a');
  });

  it('is the first URL the item had, so the row keeps focus', () => {
    expect(rowKey(item('c', { previousUrls: ['a', 'b'] }))).toBe('a');
  });
});

describe('renameEvidence', () => {
  it('returns the items unchanged when there are no renames', () => {
    const evidence = [item('a'), item('b')];
    expect(renameEvidence(evidence, [])).toEqual(evidence);
  });

  it('applies the saved URL and remembers the requested one', () => {
    const [renamed] = renameEvidence([item('a')], [{ requested: 'a', saved: 'b' }]);
    expect(renamed).toMatchObject({ url: 'b', previousUrls: ['a'] });
  });

  it('does not add previousUrls to an item that was not renamed', () => {
    const [same] = renameEvidence([item('a')], [{ requested: 'x', saved: 'y' }]);
    expect(same).not.toHaveProperty('previousUrls');
  });

  it('merges items that end up with the same URL, keeping every old URL once', () => {
    const result = renameEvidence(
      [item('a', { title: 'first' }), item('b', { title: 'second' }), item('c')],
      [
        { requested: 'a', saved: 'c' },
        { requested: 'b', saved: 'c' },
      ],
    );
    expect(result).toHaveLength(1);
    expect(result[0]).toMatchObject({ url: 'c', title: 'first' });
    expect([...(result[0]?.previousUrls ?? [])].sort()).toEqual(['a', 'b']);
  });

  it('keeps the first item data when merging', () => {
    const [merged] = renameEvidence(
      [item('a', { title: 'first' }), item('a', { title: 'second' })],
      [],
    );
    expect(merged?.title).toBe('first');
  });

  it('returns an empty list for no evidence', () => {
    expect(renameEvidence([], [{ requested: 'a', saved: 'b' }])).toEqual([]);
  });
});

describe('buildRows', () => {
  const suggestion = (
    url: string,
    overrides: Partial<EvidenceSuggestionView> = {},
  ): EvidenceSuggestionView => ({ type: 'JIRA', title: url, url, ...overrides });

  it('puts suggestions first, marked as suggested by Rovo, then extras, then selected', () => {
    const rows = buildRows([suggestion('s')], [item('e')], [item('x')]);
    expect(rows.map((row) => row.url)).toEqual(['s', 'e', 'x']);
    expect(rows[0]?.suggestedByRovo).toBe(true);
  });

  it('shows a suggestion that is already attached as the attached item, in one row', () => {
    const attached = item('s', { title: 'attached', suggestedByRovo: true });
    const rows = buildRows([suggestion('s', { title: 'suggested' })], [], [attached]);
    expect(rows).toEqual([attached]);
  });

  it('matches an attached item through its previous URL', () => {
    const attached = item('new', { previousUrls: ['s'] });
    expect(buildRows([suggestion('s')], [], [attached])).toEqual([attached]);
  });

  it('matches the same external item under another URL', () => {
    const attached = item('url-2', { type: 'JIRA', externalId: 'ABC-1' });
    const rows = buildRows([suggestion('url-1', { externalId: 'ABC-1' })], [], [attached]);
    expect(rows).toEqual([attached]);
  });

  it('does not match Bitbucket items by number, only by URL', () => {
    const attached = item('repo-b/pr/7', { type: 'BITBUCKET', externalId: '7' });
    const rows = buildRows(
      [suggestion('repo-a/pr/7', { type: 'BITBUCKET', externalId: '7' })],
      [],
      [attached],
    );
    expect(rows.map((row) => row.url)).toEqual(['repo-a/pr/7', 'repo-b/pr/7']);
  });

  it('does not match items of different type with the same external id', () => {
    const attached = item('b', { type: 'CONFLUENCE', externalId: '1' });
    const rows = buildRows([suggestion('a', { type: 'JIRA', externalId: '1' })], [], [attached]);
    expect(rows).toHaveLength(2);
  });

  it('does not repeat an item that is both extra and selected', () => {
    expect(buildRows([], [item('a')], [item('a')])).toHaveLength(1);
  });

  it('returns no rows for no input', () => {
    expect(buildRows([], [], [])).toEqual([]);
  });
});

describe('Loom videos', () => {
  const video = item('https://www.loom.com/share/abc123', { type: 'LOOM', externalId: 'abc123' });
  const pasted = item('https://loom.com/share/abc123?sid=zzz');

  it('reads the video id from any Loom share link', () => {
    expect(loomVideoId('https://www.loom.com/share/abc123')).toBe('abc123');
    expect(loomVideoId('https://loom.com/share/abc123/?sid=zzz')).toBe('abc123');
    expect(loomVideoId('https://example.com/share/abc123')).toBeUndefined();
    expect(loomVideoId('https://loom.com.evil.example/share/abc123')).toBeUndefined();
    expect(loomVideoId('not a url')).toBeUndefined();
  });

  it('treats two links to the same video as the same item', () => {
    expect(sharesUrl(video, pasted)).toBe(true);
    expect(sharesUrl(video, item('https://www.loom.com/share/other'))).toBe(false);
  });

  it('shows one row for a pasted link and its video', () => {
    expect(buildRows([], [], [video, pasted])).toHaveLength(1);
  });

  it('finds the sourced row a pasted link duplicates', () => {
    expect(findSourcedTwin(pasted, [item('x'), video])).toBe(video);
  });

  it('finds nothing for a link that is not a listed video, or for a sourced item', () => {
    expect(findSourcedTwin(pasted, [item('x')])).toBeUndefined();
    expect(findSourcedTwin(item('https://x.test/a'), [video])).toBeUndefined();
    expect(findSourcedTwin(item('https://x.test/a', { type: 'JIRA' }), [item('https://x.test/a', { type: 'JIRA' })])).toBeUndefined();
  });
});

describe('buildSearchRows', () => {
  const found = (url: string) => ({ type: 'JIRA' as const, title: url, url });

  it('shows only the results, in order, as unticked suggestions', () => {
    const rows = buildSearchRows([found('a'), found('b')], [item('picked')]);
    expect(rows.map((row) => row.url)).toEqual(['a', 'b']);
    expect(rows[0]?.suggestedByRovo).toBe(true);
  });

  it('shows a result that is already attached as that attached item', () => {
    const attached = item('a', { suggestedByRovo: false, title: 'Renamed' });
    const rows = buildSearchRows([found('a')], [attached]);
    expect(rows).toEqual([attached]);
  });

  it('does not repeat an item', () => {
    expect(buildSearchRows([found('a'), found('a')], [])).toHaveLength(1);
  });
});
