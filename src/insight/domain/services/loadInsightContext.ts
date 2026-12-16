import type { ParticipantNameReader } from '../../../answer/domain/ports';
import { err, ok } from '../../../shared/result';
import type { Result } from '../../../shared/types';
import type { InsightViewer, Participant, Review, ReviewInsightData } from '../entities';
import type {
  InsightDataReader,
  InsightReviewRepository,
  ParticipantAvatarReader,
  PersonKeyProvider,
  PersonSummaryRepository,
  ProjectMembershipReader,
  TeamNameReader,
} from '../ports';
import { resolveInsightScope } from './resolveInsightScope';

export interface InsightReadDependencies {
  readonly reviews: InsightReviewRepository;
  readonly data: InsightDataReader;
  readonly names: ParticipantNameReader;
  /** Absent = `Ratings by user` shows the default avatar. */
  readonly avatars?: ParticipantAvatarReader;
  readonly teams: TeamNameReader;
  readonly keys: PersonKeyProvider;
  readonly summaries: PersonSummaryRepository;
  /** Absent = no heatmap and no project filter (D-13). */
  readonly projects?: ProjectMembershipReader;
}

export interface InsightContext {
  readonly review: Review & { readonly status: 'OPEN' | 'CLOSED' };
  readonly data: ReviewInsightData;
  /** Participants the viewer may see. */
  readonly participants: readonly Participant[];
}

const isLaunched = (review: Review): review is InsightContext['review'] =>
  review.status !== 'DRAFT';

/** Permission first: who is neither HR nor a manager here learns nothing about the review. */
export const loadInsightContext = async (
  input: { readonly reviewId: string; readonly viewer: InsightViewer },
  dependencies: Pick<InsightReadDependencies, 'reviews' | 'data'>,
): Promise<Result<InsightContext>> => {
  const review = await dependencies.reviews.getReview(input.reviewId);
  if (!review) {
    return input.viewer.isHrAdmin
      ? err('NOT_FOUND', 'Review not found')
      : err('FORBIDDEN', 'You do not have access to these insights');
  }
  const data = await dependencies.data.loadReviewData(review.id);
  const scope = resolveInsightScope(input.viewer, data.participants);
  if (!scope.ok) return scope;
  if (!isLaunched(review)) {
    // A manager must not learn that a Draft exists: only HR sees why there are no insights.
    return input.viewer.isHrAdmin
      ? err('VALIDATION_ERROR', 'Insights are not available yet')
      : err('FORBIDDEN', 'You do not have access to these insights');
  }
  const visible = scope.value;
  return ok({
    review,
    data,
    participants:
      visible.kind === 'ALL'
        ? data.participants
        : data.participants.filter((p) => visible.accountIds.has(p.accountId)),
  });
};
