import type {
  Answer,
  Assignment,
  Evidence,
  Participant,
  Question,
  Review,
} from '../../shared/types';

/** Everything of one loaded set: five reviews (four Closed, one Open). */
export interface SampleDataSet {
  /** `isSample` true, `createdBy` = the loader. */
  readonly reviews: readonly Review[];
  readonly questions: readonly Question[];
  /** Includes the loader (with the chosen team id) when they are not a member of the team. */
  readonly participants: readonly Participant[];
  readonly assignments: readonly Assignment[];
  /** Only of the Closed reviews. */
  readonly answers: readonly Answer[];
  /** Only of the Closed reviews. */
  readonly evidence: readonly Evidence[];
}

export interface SampleDataRepository {
  /**
   * Writes the set in multi-row INSERT batches, one table after another, sequentially:
   * reviews first (so Remove always finds them), then children. Never one query per row.
   */
  insertSet(set: SampleDataSet): Promise<void>;
  countSampleReviews(): Promise<number>;
  /** Fixed statements over `is_sample = 1`; no per-row queries. Returns reviews removed. */
  removeAll(): Promise<number>;
  /** Compensation after a failed Add: same statements, limited to these review ids. */
  removeByIds(reviewIds: readonly string[]): Promise<void>;
}
