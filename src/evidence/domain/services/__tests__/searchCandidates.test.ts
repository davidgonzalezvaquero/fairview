import type { EvidenceCandidate } from '../../entities';
import { searchCandidates } from '../searchCandidates';

const item = (
  title: string,
  overrides: Partial<EvidenceCandidate> = {},
): EvidenceCandidate => ({
  type: 'JIRA',
  externalId: title,
  title,
  url: `https://x.test/${encodeURIComponent(title)}`,
  activityDates: ['2026-12-01T00:00:00Z'],
  ...overrides,
});

describe('searchCandidates', () => {
  it('matches title and description', () => {
    const list = [item('Bridge rollout'), item('Other', { description: 'about the bridge' }), item('Nope')];
    expect(searchCandidates(list, { text: 'bridge' }).items.map((i) => i.title)).toEqual([
      'Bridge rollout',
      'Other',
    ]);
  });

  it('is case- and accent-insensitive', () => {
    const list = [item('Mejorar la Comunicación')];
    expect(searchCandidates(list, { text: 'COMUNICACION' }).total).toBe(1);
    expect(searchCandidates([item('comunicacion')], { text: 'Comunicación' }).total).toBe(1);
  });

  it('requires every word', () => {
    const list = [item('alpha beta'), item('alpha gamma')];
    expect(searchCandidates(list, { text: 'alpha beta' }).items).toHaveLength(1);
  });

  it('treats regex characters literally', () => {
    const list = [item('plain'), item('has a.*( inside')];
    expect(searchCandidates([item('plain')], { text: 'a.*(' }).total).toBe(0);
    expect(searchCandidates(list, { text: 'a.*(' }).items.map((i) => i.title)).toEqual([
      'has a.*( inside',
    ]);
  });

  it('empty or blank text keeps everything, newest activity first', () => {
    const list = [
      item('old', { activityDates: ['2026-11-01T00:00:00Z'] }),
      item('new', { activityDates: ['2026-12-05T00:00:00Z'] }),
    ];
    expect(searchCandidates(list, { text: '   ' }).items.map((i) => i.title)).toEqual(['new', 'old']);
    expect(searchCandidates(list, { text: '' }).total).toBe(2);
  });

  it('ranks title matches before description-only matches, then newest', () => {
    const list = [
      item('desc newest', { description: 'bridge', activityDates: ['2026-12-09T00:00:00Z'] }),
      item('bridge old', { activityDates: ['2026-11-01T00:00:00Z'] }),
      item('bridge new', { activityDates: ['2026-12-02T00:00:00Z'] }),
    ];
    expect(searchCandidates(list, { text: 'bridge' }).items.map((i) => i.title)).toEqual([
      'bridge new',
      'bridge old',
      'desc newest',
    ]);
  });

  it('counts ignore the type filter, total respects it', () => {
    const list = [
      item('bridge a'),
      item('bridge b', { type: 'LOOM' }),
      item('bridge c', { type: 'LOOM' }),
      item('other', { type: 'GOAL' }),
    ];
    const result = searchCandidates(list, { text: 'bridge', types: ['LOOM'] });
    expect(result.total).toBe(2);
    expect(result.counts).toEqual({ JIRA: 1, LOOM: 2 });
    expect(result.items.every((i) => i.type === 'LOOM')).toBe(true);
  });

  it('offset and pageSize slice the page', () => {
    const list = Array.from({ length: 25 }, (_, n) =>
      item(`t${String(n).padStart(2, '0')}`, { activityDates: [`2026-12-${String(25 - n).padStart(2, '0')}T00:00:00Z`] }),
    );
    expect(searchCandidates(list, { text: '' }).items).toHaveLength(10);
    const page = searchCandidates(list, { text: '', offset: 10, pageSize: 5 });
    expect(page.items.map((i) => i.title)).toEqual(['t10', 't11', 't12', 't13', 't14']);
    expect(page.total).toBe(25);
  });

  it('caps the text at 100 characters', () => {
    const list = [item('a'.repeat(100))];
    expect(searchCandidates(list, { text: 'a'.repeat(100) + 'zzz' }).total).toBe(1);
  });
});
