import type { SourcedEvidenceType } from '../../../../shared/types';
import type { EvidenceCandidate } from '../../entities';
import type { EvidenceLookup, EvidenceSearchQuery, EvidenceSource } from '../../ports';

export const candidate = (overrides: Partial<EvidenceCandidate> = {}): EvidenceCandidate => ({
  type: 'JIRA',
  externalId: 'FV-1',
  title: 'Ship the release',
  url: 'https://site.atlassian.net/browse/FV-1',
  activityDates: ['2026-09-14T10:00:00.000Z'],
  ...overrides,
});

export const found = (overrides: Partial<EvidenceCandidate> = {}): EvidenceLookup => ({
  kind: 'FOUND',
  candidate: candidate(overrides),
});

/** Answers by exact URL; any other URL is not recognised. */
export const source = (
  type: SourcedEvidenceType,
  lookups: Readonly<Record<string, EvidenceLookup>> = {},
): jest.Mocked<EvidenceSource> => ({
  type,
  searchItems: jest.fn<ReturnType<EvidenceSource['searchItems']>, [EvidenceSearchQuery]>(
    async () => [],
  ),
  findByUrl: jest.fn<Promise<EvidenceLookup>, [string, EvidenceSearchQuery]>(
    async (url) => lookups[url] ?? { kind: 'NOT_RECOGNISED' },
  ),
});
