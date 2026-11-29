import { found, source } from '../../../../evidence/domain/services/__fixtures__/evidenceFakes';
import type { EvidenceSource } from '../../../../evidence/domain/ports';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Answer, EvidenceInput, Rating } from '../../../../shared/types';
import { getAssessment } from '../getAssessment';
import { saveAnswer } from '../saveAnswer';
import { submitAssignment } from '../submitAssignment';
import {
  answer,
  assignment,
  makeDependencies,
  storedEvidence,
} from '../__fixtures__/assessmentFakes';

const url = 'https://site.atlassian.net/browse/FV-1';
const access = { actorAccountId: 'acc-me', assignmentId: 'a1' };
const save = { ...access, questionId: 'r1-q1', rating: 5 as Rating };
const link = (value: string): EvidenceInput => ({ url: value, suggestedByRovo: false });
const self = assignment({ type: 'SELF', revieweeId: 'acc-me', peerLabel: undefined });

describe('saveAnswer evidence', () => {
  it('saves a peer 5 without evidence', async () => {
    const result = await saveAnswer(save, makeDependencies());

    expect(result).toMatchObject({ ok: true, value: { rating: 5, evidence: [] } });
  });

  it('writes verified evidence once and returns it without answerId', async () => {
    const dependencies = makeDependencies({ sources: [source('JIRA', { [url]: found() })] });

    const result = await saveAnswer({ ...save, evidence: [link(url), link(url)] }, dependencies);

    expect(result.ok && result.value.evidence).toEqual([
      {
        id: 'new-id',
        type: 'JIRA',
        externalId: 'FV-1',
        title: 'Ship the release',
        url,
        suggestedByRovo: false,
      },
    ]);
    expect(dependencies.evidence.replaceForAnswer).toHaveBeenCalledWith('new-id', [
      expect.objectContaining({ answerId: 'new-id', url }),
    ]);
  });

  it('keeps saved links without calling the sources', async () => {
    const jira = source('JIRA');
    const dependencies = makeDependencies({
      answers: [answer('r1-q1')],
      evidence: [storedEvidence('ans-r1-q1')],
      sources: [jira],
    });

    const result = await saveAnswer({ ...save, evidence: [link(url)] }, dependencies);

    expect(result).toMatchObject({ ok: true, value: { evidence: [{ id: 'ev-ans-r1-q1' }] } });
    expect(jira.findByUrl).not.toHaveBeenCalled();
  });

  it('keeps the evidence when absent and removes it with an empty list', async () => {
    const seed = { answers: [answer('r1-q1')], evidence: [storedEvidence('ans-r1-q1')] };
    const kept = makeDependencies(seed);
    const removed = makeDependencies(seed);

    expect(await saveAnswer(save, kept)).toMatchObject({
      value: { evidence: [{ id: 'ev-ans-r1-q1' }] },
    });
    expect(kept.evidence.replaceForAnswer).not.toHaveBeenCalled();
    expect(await saveAnswer({ ...save, evidence: [] }, removed)).toMatchObject({
      value: { evidence: [] },
    });
    expect(removed.evidence.replaceForAnswer).toHaveBeenCalledWith('ans-r1-q1', []);
  });

  it.each([
    ['a javascript link', [link('https://example.com/a'), link('javascript:alert(1)')]],
    ['an out of period link', [link('https://example.com/a'), link(url)]],
    ['more than 5 new links', [1, 2, 3, 4, 5, 6].map((n) => link(`https://example.com/${n}`))],
    ['more than 20 links', Array.from({ length: 21 }, (_, n) => link(`https://example.com/${n}`))],
    ['a malformed item', [{ url } as EvidenceInput]],
  ])('writes nothing with %s', async (_name, evidence) => {
    const jira = source('JIRA', { [url]: found({ activityDates: ['2025-01-01'] }) });
    const dependencies = makeDependencies({ sources: [jira] });

    const result = await saveAnswer({ ...save, evidence }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(dependencies.answers.saveAnswer).not.toHaveBeenCalled();
    expect(dependencies.evidence.replaceForAnswer).not.toHaveBeenCalled();
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
  });
});

describe('saveAnswer rejected links', () => {
  const outOfPeriod = found({ activityDates: ['2025-01-01'] });
  const other = 'https://site.atlassian.net/browse/FV-2';

  it('reports every rejected link as sent and saves nothing', async () => {
    const dependencies = makeDependencies({
      sources: [source('JIRA', { [url]: outOfPeriod, [other]: outOfPeriod })],
    });
    const upper = 'HTTPS://site.atlassian.net/browse/FV-1';
    const evidence = [
      link('javascript:alert(1)'),
      link('https://example.com/ok'),
      link(upper),
      link(url),
      link(other),
      link('not a link'),
    ];

    const result = await saveAnswer({ ...save, evidence }, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(!result.ok && result.error.rejectedUrls).toEqual([
      'javascript:alert(1)',
      upper,
      url,
      other,
      'not a link',
    ]);
    expect(dependencies.answers.saveAnswer).not.toHaveBeenCalled();
    expect(dependencies.evidence.replaceForAnswer).not.toHaveBeenCalled();
  });

  const broken = {
    ...source('JIRA'),
    findByUrl: async (): Promise<never> => {
      throw new Error('down');
    },
  };

  it.each([
    ['a source failure', [link(url)], 'INTERNAL_ERROR'],
    [
      'too many new links',
      [1, 2, 3, 4, 5, 6].map((n) => link(`https://example.com/${n}`)),
      'VALIDATION_ERROR',
    ],
  ])('names no link on %s', async (_name, evidence, code) => {
    const logged = jest.spyOn(console, 'error').mockImplementation(() => undefined);

    const result = await saveAnswer({ ...save, evidence }, makeDependencies({ sources: [broken] }));

    expect(result).toMatchObject({ ok: false, error: { code } });
    expect(!result.ok && result.error).not.toHaveProperty('rejectedUrls');
    logged.mockRestore();
  });
});

describe('saveAnswer renamed links', () => {
  const sent = 'https://site.atlassian.net/browse/FV-1?focused=1';
  const alias = 'https://site.atlassian.net/i/FV-1';
  const jira = (): EvidenceSource =>
    source('JIRA', { [sent]: found(), [alias]: found(), [url]: found() });

  it('returns each link saved under another URL, also when deduplicated', async () => {
    const dependencies = makeDependencies({ sources: [jira()] });

    const result = await saveAnswer(
      { ...save, evidence: [link(sent), link(alias), link(url)] },
      dependencies,
    );

    expect(result.ok && result.value.evidence).toHaveLength(1);
    expect(result.ok && result.value.renamedEvidenceUrls).toEqual([
      { requested: sent, saved: url },
      { requested: alias, saved: url },
    ]);
  });

  it('reports a normalisation and omits the field when nothing changes', async () => {
    const upper = 'HTTPS://Example.com';

    const renamed = await saveAnswer({ ...save, evidence: [link(upper)] }, makeDependencies());
    const same = await saveAnswer(
      { ...save, evidence: [link(url)] },
      makeDependencies({ sources: [jira()] }),
    );

    expect(renamed).toMatchObject({
      value: { renamedEvidenceUrls: [{ requested: upper, saved: 'https://example.com/' }] },
    });
    expect(same.ok && same.value).not.toHaveProperty('renamedEvidenceUrls');
  });

  it('keeps the saved row when its original link is sent again', async () => {
    const dependencies = makeDependencies({
      answers: [answer('r1-q1')],
      evidence: [storedEvidence('ans-r1-q1')],
      sources: [jira()],
    });

    const result = await saveAnswer({ ...save, evidence: [link(sent), link(url)] }, dependencies);

    expect(result).toMatchObject({
      value: {
        evidence: [{ id: 'ev-ans-r1-q1', url }],
        renamedEvidenceUrls: [{ requested: sent, saved: url }],
      },
    });
    expect(result.ok && result.value.evidence).toHaveLength(1);
  });
});

describe('getAssessment evidence', () => {
  it('fills evidence and required ratings for a peer', async () => {
    const dependencies = makeDependencies({
      answers: [answer('r1-q1')],
      evidence: [storedEvidence('ans-r1-q1')],
    });

    const result = await getAssessment(access, dependencies);

    expect(result).toMatchObject({
      ok: true,
      value: {
        evidenceRequiredRatings: [1, 5],
        maxNewEvidencePerSave: 5,
        answers: [{ evidence: [{ id: 'ev-ans-r1-q1', url }] }],
      },
    });
    expect(JSON.stringify(result)).not.toContain('answerId');
    expect(findPeerAuthorLeak(result)).toBeUndefined();
  });

  it('requires nothing for a self-review', async () => {
    const result = await getAssessment(access, makeDependencies({ assignments: [self] }));

    expect(result).toMatchObject({ ok: true, value: { evidenceRequiredRatings: [] } });
  });
});

describe('submitAssignment evidence', () => {
  const answers = (rating: Rating): Answer[] => [answer('r1-q1', { rating }), answer('r1-q2')];

  it.each([1, 5] as const)('rejects a peer %i without evidence', async (rating) => {
    const dependencies = makeDependencies({ answers: answers(rating) });

    const result = await submitAssignment(access, dependencies);

    expect(result).toMatchObject({ ok: false, error: { code: 'VALIDATION_ERROR' } });
    expect(dependencies.assignments.updateStatus).not.toHaveBeenCalled();
  });

  it.each([1, 5] as const)('accepts a peer %i with evidence', async (rating) => {
    const dependencies = makeDependencies({
      answers: answers(rating),
      evidence: [storedEvidence('ans-r1-q1')],
    });

    expect(await submitAssignment(access, dependencies)).toMatchObject({ ok: true });
  });

  it.each([2, 3, 4] as const)('accepts a peer %i without evidence', async (rating) => {
    const dependencies = makeDependencies({ answers: answers(rating) });

    expect(await submitAssignment(access, dependencies)).toMatchObject({ ok: true });
  });

  it.each([1, 5] as const)('accepts a self %i without evidence', async (rating) => {
    const dependencies = makeDependencies({ assignments: [self], answers: answers(rating) });

    expect(await submitAssignment(access, dependencies)).toMatchObject({ ok: true });
  });
});
