import type { Assignment } from '../../../shared/types';

/** D-03: peer authors are exposed only as stable backend-generated labels. */
export const peerDisplayName = (assignment: Assignment): string =>
  `Peer ${assignment.peerLabel ?? 'A'}`;
