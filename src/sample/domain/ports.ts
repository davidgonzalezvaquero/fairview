import type { EvidenceCandidate } from '../../evidence/domain/entities';
import type {
  Answer,
  Assignment,
  Evidence,
  IsoDateTime,
  Participant,
  Question,
  Review,
} from '../../shared/types';

/** Everything of one loaded set: up to eight Closed reviews and one Open. */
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

/** Tells people from apps and bots (D-07 point 15: sample data is only for people). */
export interface PeopleFilter {
  /**
   * The subset of `accountIds` that Jira does not know to be something else than a person
   * (account type `atlassian`). An account Jira does not return is kept: it is not shown as
   * a bot. In batches, never one request per account. Rejects when Jira cannot be read.
   */
  keepPeople(accountIds: readonly string[]): Promise<ReadonlySet<string>>;
}

/** Jira activity of the people of a set over the whole span, as the loader. Never an LLM. */
export interface SampleEvidenceReader {
  /**
   * Work items with activity of each of `subjectAccountIds` between `from` and `to`: assigned,
   * reported (created) and the person's own comments on them, found with Jira JQL in batches for
   * all people at once (the Teamwork Graph lists miss older work). Each candidate carries EVERY
   * activity date found inside the span (creation and resolution of owned issues, the person's
   * own comments), so the caller can share them out per period. Deduplicated by issue, Jira only.
   * The map has an entry per requested person (empty when nothing was read).
   * At `deadlineMs` it returns what it has read; it rejects only if nothing could be read.
   * Errors carry no ids (D-03).
   */
  readActivity(input: {
    readonly subjectAccountIds: readonly string[];
    readonly from: IsoDateTime;
    readonly to: IsoDateTime;
    readonly deadlineMs: number;
  }): Promise<ReadonlyMap<string, readonly EvidenceCandidate[]>>;
}
