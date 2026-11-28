export type { Question, Rating, Review, ReviewStatus } from '../../shared/types';
import type { ReviewQuestionInput } from '../../shared/types';

/**
 * Only texts visible in the wireframes are used (D-09). The three blank rows
 * are shown in the wizard but are not persisted until HR fills them in.
 */
export const QUESTION_TEMPLATE: readonly ReviewQuestionInput[] = [
  { title: 'Execution', competency: 'Execution' },
  { title: 'Delivery', competency: 'Delivery' },
  { title: '', competency: '' },
  { title: '', competency: '' },
  { title: '', competency: '' },
];

export interface ReviewParticipantView {
  readonly accountId: string;
  readonly displayName: string;
  readonly teamId: string;
  readonly managerAccountId?: string;
  readonly managerDisplayName?: string;
  readonly peers: readonly AssignedPeerView[];
}

/** Internal only: `reviewerAccountId` is never copied into an API view model. */
export interface AssignedPeerView {
  readonly assignmentId: string;
  readonly reviewerAccountId: string;
  readonly displayName: string;
  readonly reason?: string;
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
