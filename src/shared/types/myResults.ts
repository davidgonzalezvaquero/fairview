/**
 * FV-8 `My results` views (.claude/plans/contracts/block5.md).
 *
 * The viewer only ever sees their own results, of CLOSED reviews. Peer data is averages and
 * counts only: no individual peer answer, label, comment, evidence item or author (D-03).
 * Every number is calculated in the backend. `null` = no value (painted as a dash).
 */
import type { IsoDateTime, Rating } from './domain';
import type { PersonSummaryView } from './insights';

export interface MyResultRowView {
  readonly reviewId: string;
  readonly reviewName: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  /** Null without a submitted self-review. */
  readonly selfAverage: number | null;
  /** True without 3 of 3 submitted peer reviews: the two peer fields below are null. */
  readonly peersHidden: boolean;
  readonly peersAverage: number | null;
  /** Share of peer answers that carry evidence. */
  readonly evidencePercentage: number | null;
  /** True for an in-app sample review (D-07): the row shows the `Sample` label. */
  readonly isSample?: boolean;
}

export interface MyResultQuestionView {
  readonly questionId: string;
  readonly order: number;
  readonly title: string;
  /** The category of the question (D-09), shown above its title. */
  readonly competency: string;
  readonly selfRating: Rating | null;
  readonly peersAverage: number | null;
}

export interface MyResultDetailView {
  readonly reviewId: string;
  readonly reviewName: string;
  readonly periodFrom: IsoDateTime;
  readonly periodTo: IsoDateTime;
  readonly selfAverage: number | null;
  readonly peersHidden: boolean;
  readonly peersAverage: number | null;
  /** Self evidence items plus, only with 3 of 3, peer evidence items. A count, never items. */
  readonly evidenceItems: number;
  /** Sorted by `order`. */
  readonly questions: readonly MyResultQuestionView[];
  /** Only with 3 of 3 and once generated. */
  readonly summary?: PersonSummaryView;
  readonly isSample?: boolean;
}

/** The actor comes from the backend context, never from the payload. */
export type GetMyResultsRequest = Record<string, never>;

export interface GetMyResultsResponse {
  /** CLOSED reviews about the viewer, newest period first. */
  readonly results: readonly MyResultRowView[];
}

export interface GetMyResultDetailRequest {
  readonly reviewId: string;
}

export type GetMyResultDetailResponse = MyResultDetailView;
