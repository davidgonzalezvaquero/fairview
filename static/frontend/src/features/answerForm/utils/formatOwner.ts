import type { AssessmentFormView } from '@shared/types';

interface OwnerStyle {
  /** Only affects `your`: names keep their own casing. */
  readonly capitalized: boolean;
}

/** Possessive for the person whose work is shown: `your` for a self review, else `Ana’s`. */
export const formatOwner = (
  { type, revieweeName }: Pick<AssessmentFormView, 'type' | 'revieweeName'>,
  { capitalized }: OwnerStyle,
): string => {
  if (type === 'SELF') return capitalized ? 'Your' : 'your';
  return `${revieweeName.split(' ')[0]}’s`;
};
