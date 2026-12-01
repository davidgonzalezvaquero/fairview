import {
  assignment,
  makeDependencies,
} from '../../../../answer/domain/services/__fixtures__/assessmentFakes';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { EvidenceSource } from '../../ports';
import { resolveEvidence } from '../resolveEvidence';
import { verifyEvidenceLink } from '../verifyEvidenceLink';
import { found, source } from '../__fixtures__/evidenceFakes';

const url = 'https://site.atlassian.net/browse/FV-1';
const input = { actorAccountId: 'acc-me', assignmentId: 'a1', url };

const verify = (
  sources: readonly EvidenceSource[],
  link = url,
): ReturnType<typeof verifyEvidenceLink> =>
  verifyEvidenceLink({ ...input, url: link }, makeDependencies({ sources }));

beforeEach(() => jest.spyOn(console, 'error').mockImplementation(() => undefined));
afterEach(() => jest.restoreAllMocks());

describe('verifyEvidenceLink', () => {
  it('returns an item inside the period without dates or accountIds', async () => {
    const jira = source('JIRA', { [url]: found() });

    const result = await verify([jira]);

    expect(result).toEqual({
      ok: true,
      value: { type: 'JIRA', externalId: 'FV-1', title: 'Ship the release', url },
    });
    expect(jira.findByUrl).toHaveBeenCalledWith(
      url,
      expect.objectContaining({ subjectAccountId: 'acc-lucia' }),
    );
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    expect(JSON.stringify(result)).not.toContain('acc-');
  });

  it.each([
    ['outside the period', found({ activityDates: ['2025-01-01'] })],
    ['unverifiable', { kind: 'UNVERIFIABLE' as const }],
  ])('rejects an item that is %s', async (_name, lookup) => {
    const result = await verify([source('JIRA', { [url]: lookup })]);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });

  it('keeps an external link unchecked, with the URL as title', async () => {
    const bitbucket = source('BITBUCKET');
    const external = 'https://example.com/report';

    const result = await verify([source('JIRA'), source('CONFLUENCE'), bitbucket], external);

    expect(result).toEqual({ ok: true, value: { type: 'LINK', title: external, url: external } });
    expect(bitbucket.findByUrl).not.toHaveBeenCalled();
  });

  it('accepts a pasted Confluence link unchecked, without asking Confluence (D-08)', async () => {
    const confluence = source('CONFLUENCE');
    const page = 'https://site.atlassian.net/wiki/spaces/X/pages/123';

    const result = await verify([source('JIRA'), confluence], page);

    expect(result).toEqual({ ok: true, value: { type: 'LINK', title: page, url: page } });
    expect(confluence.findByUrl).not.toHaveBeenCalled();
  });

  it('still verifies a suggested Confluence page against its source', async () => {
    const page = 'https://site.atlassian.net/wiki/spaces/X/pages/123';
    const confluence = source('CONFLUENCE', {
      [page]: found({ type: 'CONFLUENCE', externalId: '123', url: page }),
    });
    const period = { periodFrom: '2026-07-01', periodTo: '2026-12-31' };

    const result = await resolveEvidence(
      { url: page, suggestedByRovo: true, subjectAccountId: 'acc-lucia', ...period },
      { sources: [confluence], filterByPeriod: (items) => items },
    );

    expect(result).toMatchObject({ ok: true, value: { type: 'CONFLUENCE', externalId: '123' } });
    expect(confluence.findByUrl).toHaveBeenCalled();
  });

  it('rejects javascript links without calling any source', async () => {
    const jira = source('JIRA');

    const result = await verify([jira], 'javascript:alert(1)');

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(jira.findByUrl).not.toHaveBeenCalled();
  });

  it('does not accept a link unchecked when a source fails', async () => {
    const jira = source('JIRA');
    jira.findByUrl.mockRejectedValue(new Error('acc-lucia'));

    const result = await verify([jira]);

    expect(result).toMatchObject({ ok: false, error: { code: 'INTERNAL_ERROR' } });
    expect(JSON.stringify(jest.mocked(console.error).mock.calls)).not.toContain('acc-');
  });

  it('rejects another reviewer without calling any source', async () => {
    const jira = source('JIRA');
    const dependencies = makeDependencies({
      assignments: [assignment({ reviewerId: 'x' })],
      sources: [jira],
    });

    const result = await verifyEvidenceLink(input, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'FORBIDDEN' } });
    expect(jira.findByUrl).not.toHaveBeenCalled();
  });
});

describe('resolveEvidence for a suggested item', () => {
  const suggested = {
    url,
    suggestedByRovo: true,
    periodFrom: '2026-07-01',
    periodTo: '2026-12-31',
    subjectAccountId: 'acc-lucia',
  };

  it('consults every source and truncates the title', async () => {
    const goal = source('GOAL', { [url]: found({ type: 'GOAL', title: 'a'.repeat(600) }) });
    const dependencies = makeDependencies({ sources: [source('JIRA'), goal] });

    const result = await resolveEvidence(suggested, dependencies);

    expect(result).toMatchObject({ ok: true, value: { type: 'GOAL', suggestedByRovo: true } });
    expect(result.ok && result.value.title).toHaveLength(500);
  });

  it('rejects it when no source recognises it', async () => {
    const dependencies = makeDependencies({ sources: [source('JIRA')] });

    const result = await resolveEvidence(suggested, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
  });
});
