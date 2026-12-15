import type { EvidenceCandidateView } from '@shared/types';
import { evidenceTypeLabel } from '../evidenceTypeLabel';

const candidate = (overrides: Partial<EvidenceCandidateView>): EvidenceCandidateView => ({
  type: 'LINK',
  title: 'Title',
  url: 'https://example.com/page',
  ...overrides,
});

describe('evidenceTypeLabel', () => {
  it('names a Jira item with its key and the Jira icon', () => {
    expect(evidenceTypeLabel(candidate({ type: 'JIRA', externalId: 'ABC-1' }))).toEqual({
      text: 'Jira work item · ABC-1',
      icon: 'jira',
    });
  });

  it('names a Jira item without key', () => {
    expect(evidenceTypeLabel(candidate({ type: 'JIRA' }))).toEqual({
      text: 'Jira work item',
      icon: 'jira',
    });
    expect(evidenceTypeLabel(candidate({ type: 'JIRA', externalId: '' }))).toEqual({
      text: 'Jira work item',
      icon: 'jira',
    });
  });

  it('names a Confluence page with its icon', () => {
    expect(evidenceTypeLabel(candidate({ type: 'CONFLUENCE', externalId: '42' }))).toEqual({
      text: 'Confluence page',
      icon: 'confluence',
    });
  });

  it('names a Bitbucket pull request with its number and no icon', () => {
    expect(evidenceTypeLabel(candidate({ type: 'BITBUCKET', externalId: '7' }))).toEqual({
      text: 'Bitbucket · PR #7',
    });
  });

  it('names a Bitbucket item without a number', () => {
    expect(evidenceTypeLabel(candidate({ type: 'BITBUCKET' }))).toEqual({ text: 'Bitbucket' });
  });

  it('names a goal', () => {
    expect(evidenceTypeLabel(candidate({ type: 'GOAL' }))).toEqual({ text: 'Goal' });
  });

  it.each(['https://loom.com/share/abc', 'https://www.loom.com/share/abc'])(
    'recognizes the Loom link %s',
    (url) => {
      expect(evidenceTypeLabel(candidate({ type: 'LINK', url }))).toEqual({
        text: 'Loom video',
        icon: 'loom',
      });
    },
  );

  it.each([
    'https://example.com/page',
    'https://notloom.com/share/abc',
    'https://loom.com.evil.example/share/abc',
    'https://example.com/loom.com',
    'not a url',
    '',
  ])('treats %p as a plain link', (url) => {
    expect(evidenceTypeLabel(candidate({ type: 'LINK', url }))).toEqual({ text: 'Link' });
  });

  it('labels a LOOM item with the Loom icon', () => {
    expect(
      evidenceTypeLabel(
        candidate({ type: 'LOOM', title: 'x', url: 'https://www.loom.com/share/abc' }),
      ),
    ).toEqual({ text: 'Loom video', icon: 'loom' });
  });

  it('only looks for Loom in LINK items', () => {
    expect(evidenceTypeLabel(candidate({ type: 'GOAL', url: 'https://loom.com/x' }))).toEqual({
      text: 'Goal',
    });
  });
});
