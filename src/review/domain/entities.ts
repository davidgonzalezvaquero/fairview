export type { Question, Rating, Review, ReviewStatus } from '../../shared/types';
import type { AssignmentStatus, ReviewQuestionInput } from '../../shared/types';

/** The five competencies confirmed by the product (D-09). HR can edit them. */
export const QUESTION_TEMPLATE: readonly ReviewQuestionInput[] = [
  { title: 'Execution', competency: 'Execution' },
  { title: 'Delivery', competency: 'Delivery' },
  { title: 'Collaboration', competency: 'Collaboration' },
  { title: 'Communication', competency: 'Communication' },
  { title: 'Ownership', competency: 'Ownership' },
];

export interface ReviewParticipantView {
  readonly accountId: string;
  readonly displayName: string;
  readonly avatarUrl?: string;
  readonly teamId: string;
  readonly managerAccountId?: string;
  readonly managerDisplayName?: string;
  readonly peers: readonly AssignedPeerView[];
  readonly selfReviewStatus: AssignmentStatus;
}

/** Internal only: `reviewerAccountId` is never copied into an API view model. */
export interface AssignedPeerView {
  readonly assignmentId: string;
  readonly reviewerAccountId: string;
  /** The reviewer's real name. */
  readonly displayName: string;
  readonly reason?: string;
  readonly status: AssignmentStatus;
}

/** True when a Draft edit changes the inputs used to assign peers. */
export const requiresAssignmentRecalculation = (
  previous: { readonly periodFrom: string; readonly periodTo: string; readonly teamIds: readonly string[] },
  next: { readonly periodFrom: string; readonly periodTo: string; readonly teamIds: readonly string[] },
): boolean =>
  previous.periodFrom !== next.periodFrom ||
  previous.periodTo !== next.periodTo ||
  previous.teamIds.length !== next.teamIds.length ||
  previous.teamIds.some((teamId, index) => next.teamIds[index] !== teamId);
