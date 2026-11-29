import {
  answer,
  assignment,
  storedEvidence,
} from '../../../../answer/domain/services/__fixtures__/assessmentFakes';
import { findPeerAuthorLeak } from '../../../../shared/anonymity';
import type { Assignment, PeerLabel } from '../../../../shared/types';
import { anonymizePeerAnswers, type AnonymizedPeerAnswers } from '../anonymizePeerAnswers';

const peer = (label: PeerLabel, overrides: Partial<Assignment> = {}): Assignment =>
  assignment({
    id: `assignment-${label}`,
    reviewerId: `acc-${label}`,
    peerLabel: label,
    status: 'SUBMITTED',
    ...overrides,
  });

const run = (assignments: readonly Assignment[]): AnonymizedPeerAnswers =>
  anonymizePeerAnswers({
    assignments,
    answers: [
      answer('r1-q1', { id: 'secret-answer', assignmentId: 'assignment-A', comment: 'Good' }),
    ],
    evidence: [storedEvidence('secret-answer', { id: 'ev-1' })],
  });

describe('anonymizePeerAnswers', () => {
  it('returns the 3 peers ordered by label without any author trace', () => {
    const result = run([peer('C'), peer('A'), peer('B')]);

    expect(result).toMatchObject({
      hidden: false,
      peers: [
        {
          label: 'A',
          answers: [
            { questionId: 'r1-q1', rating: 3, comment: 'Good', evidence: [{ id: 'ev-1' }] },
          ],
        },
        { label: 'B', answers: [] },
        { label: 'C', answers: [] },
      ],
    });
    expect(findPeerAuthorLeak(result)).toBeUndefined();
    const json = JSON.stringify(result);
    for (const secret of ['acc-', 'assignment', 'secret-answer', 'answerId']) {
      expect(json).not.toContain(secret);
    }
  });

  it.each([
    ['fewer than 3 peers', [peer('A'), peer('B')]],
    ['2 of 3 submitted', [peer('A'), peer('B'), peer('C', { status: 'IN_PROGRESS' })]],
    ['a removed peer', [peer('A'), peer('B'), peer('C', { removedAt: '2026-11-01' })]],
    ['a self-review instead of a peer', [peer('A'), peer('B'), peer('C', { type: 'SELF' })]],
    ['a repeated label', [peer('A'), peer('B'), peer('B', { id: 'other' })]],
    ['mixed reviewees', [peer('A'), peer('B'), peer('C', { revieweeId: 'acc-other' })]],
  ])('is hidden with %s', (_name, assignments) => {
    expect(run(assignments)).toEqual({ hidden: true });
  });
});
