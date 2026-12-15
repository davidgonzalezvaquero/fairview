import type { ReviewPeopleSummaryView, ReviewPersonView } from '../../../shared/types';

/** `6 users · 17 peer reviews`: every peer review expected, whatever its status. */
export const buildPeopleSummary = (
  people: readonly Pick<ReviewPersonView, 'peerCount'>[],
): ReviewPeopleSummaryView => ({
  users: people.length,
  peerReviews: people.reduce((total, person) => total + person.peerCount, 0),
});
