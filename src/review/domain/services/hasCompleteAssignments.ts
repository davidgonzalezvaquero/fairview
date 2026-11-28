/**
 * Assignments are complete when the participants and the Self assignments match one
 * to one. Self rows are written last, so they also prove the peers were written.
 */
export const hasCompleteAssignments = (
  participantIds: readonly string[],
  selfRevieweeIds: readonly string[],
): boolean => {
  const reviewees = new Set(selfRevieweeIds);
  return (
    participantIds.length > 0 &&
    participantIds.length === reviewees.size &&
    participantIds.every((id) => reviewees.has(id))
  );
};
