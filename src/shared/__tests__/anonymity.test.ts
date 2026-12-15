import { assertNoPeerAuthorLeak, findPeerAuthorLeak } from '../anonymity';

describe('D-03 absolute peer anonymity', () => {
  const safeAnswers = [
    {
      peer: 'Peer A',
      rating: 5,
      comment: 'Great collaboration',
      evidence: [{ title: 'Design doc', url: 'https://example.test/doc' }],
    },
  ];

  it('accepts peer-labelled answers', () => {
    expect(findPeerAuthorLeak(safeAnswers)).toBeUndefined();
    expect(() => assertNoPeerAuthorLeak(safeAnswers)).not.toThrow();
  });

  it.each(['accountId', 'reviewerId', 'authorAccountId', 'createdBy', 'peerAuthor'])(
    'rejects a leaked %s field at any depth',
    (field) => {
      const leaked = [{ ...safeAnswers[0], [field]: 'attacker-account' }];
      expect(findPeerAuthorLeak(leaked)).toBe(`payload[0].${field}`);
      expect(() => assertNoPeerAuthorLeak(leaked)).toThrow(/D-03/);
    },
  );

  it.each(['assignmentId', 'answerId'])('rejects %s only in peer-answer payloads', (field) => {
    const payload = [{ ...safeAnswers[0], [field]: 'id-1' }];
    expect(findPeerAuthorLeak(payload)).toBeUndefined();
    expect(() => assertNoPeerAuthorLeak(payload)).toThrow(/D-03/);
  });
});
