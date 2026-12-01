import type { AssignmentType, Result } from '../../../shared/types';
import { err, ok } from '../../../shared/result';
import type { Rating } from '../entities';

const MAX_URL_LENGTH = 2048;
const PEER_RATINGS_REQUIRING_EVIDENCE: readonly Rating[] = [1, 5];

/** Only peer reviews need evidence, and only for the ratings 1 and 5. */
export const ratingsRequiringEvidence = (type: AssignmentType): readonly Rating[] =>
  type === 'PEER' ? PEER_RATINGS_REQUIRING_EVIDENCE : [];

export const validateEvidence = (input: {
  readonly assignmentType: AssignmentType;
  readonly rating: Rating;
  readonly evidenceCount: number;
}): Result<true> => {
  if (
    ratingsRequiringEvidence(input.assignmentType).includes(input.rating) &&
    input.evidenceCount < 1
  ) {
    // TODO(D-08): only the wording for a 5 is confirmed. See docs/DECISIONS.md.
    return err(
      'VALIDATION_ERROR',
      `A ${input.rating} needs evidence. Attach at least one item to continue.`,
    );
  }
  return ok(true);
};

/** Accepts only http(s) URLs of up to 2048 characters and returns them normalised. */
export const parseEvidenceUrl = (url: unknown): Result<string> => {
  const invalid = err<string>('VALIDATION_ERROR', 'Evidence needs a valid http or https link');
  if (typeof url !== 'string' || url.length > MAX_URL_LENGTH) return invalid;

  try {
    const parsed = new URL(url.trim());
    const isWeb = parsed.protocol === 'http:' || parsed.protocol === 'https:';
    // `user:password@host` can disguise where a link really goes.
    const isPlain = parsed.username === '' && parsed.password === '';
    return isWeb && isPlain && parsed.href.length <= MAX_URL_LENGTH ? ok(parsed.href) : invalid;
  } catch {
    // Not a URL. The value is not logged: it may carry personal data.
    return invalid;
  }
};
