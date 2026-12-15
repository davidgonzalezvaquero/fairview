export type { Question, Rating, Review, ReviewStatus } from '../../shared/types';
import type { AssignmentStatus, ReviewQuestionInput } from '../../shared/types';
import type { ReviewCounts } from './ports';

/** Counts of a review with no participants or assignments. */
export const NO_REVIEW_COUNTS: ReviewCounts = {
  peopleCount: 0,
  submittedSelf: 0,
  expectedSelf: 0,
  submittedPeers: 0,
  expectedPeers: 0,
};

/**
 * Starting questions, one per competency confirmed by the product (D-09). The competency is the
 * category that groups insights; the title is the sentence people rate. HR can edit both and
 * type other competencies in the wizard.
 */
export const QUESTION_TEMPLATE: readonly ReviewQuestionInput[] = [
  {
    title: 'Plans and completes their work with the expected quality.',
    helpText: 'Think about how work was broken down, estimated and finished in the period.',
    competency: 'Execution',
  },
  {
    title: 'Delivers what they commit to, on time.',
    helpText: 'Think about commitments, deadlines and how scope changes were handled.',
    competency: 'Delivery',
  },
  {
    title: 'Works with others to reach shared goals.',
    helpText: 'Think about shared work items, reviews and help given to the team.',
    competency: 'Collaboration',
  },
  {
    title: 'Shares information and context clearly and on time.',
    helpText: 'Think about comments, pages and updates others relied on.',
    competency: 'Communication',
  },
  {
    title: 'Takes responsibility for outcomes and follows problems through.',
    helpText: 'Think about issues they picked up, unblocked or saw to the end.',
    competency: 'Ownership',
  },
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
  previous: {
    readonly periodFrom: string;
    readonly periodTo: string;
    readonly teamIds: readonly string[];
  },
  next: {
    readonly periodFrom: string;
    readonly periodTo: string;
    readonly teamIds: readonly string[];
  },
): boolean =>
  previous.periodFrom !== next.periodFrom ||
  previous.periodTo !== next.periodTo ||
  previous.teamIds.length !== next.teamIds.length ||
  previous.teamIds.some((teamId, index) => next.teamIds[index] !== teamId);
