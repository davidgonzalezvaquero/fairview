export type {
  Assignment,
  AssignmentStatus,
  AssignmentType,
  PeerLabel,
} from '../../shared/types';

/** Raw collaboration signals returned by the Teamwork Graph adapter for one reviewee/candidate pair. */
export interface CollaborationSignal {
  readonly accountId: string;
  readonly workItemsShared: number;
  readonly commentsCrossed: number;
  readonly pagesCoedited: number;
  readonly goalsShared: number;
}
