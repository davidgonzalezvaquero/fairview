import type { Rating } from '@shared/types';

/** The backend decides which ratings require evidence; this only reads that list. */
export const needsEvidence = (
  rating: Rating | undefined,
  requiredRatings: readonly Rating[],
  attachedCount: number,
): boolean => rating !== undefined && requiredRatings.includes(rating) && attachedCount === 0;
