/**
 * Idempotent DDL for the MVP data model.
 * One statement per constant; no foreign keys; no AUTO_INCREMENT.
 * `order` is stored as `order_index` because ORDER is a SQL keyword.
 */

export const CREATE_REVIEWS_TABLE = `CREATE TABLE IF NOT EXISTS reviews (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  name VARCHAR(255) NOT NULL,
  status VARCHAR(16) NOT NULL,
  period_from VARCHAR(40) NOT NULL,
  period_to VARCHAR(40) NOT NULL,
  window_opens VARCHAR(40) NOT NULL,
  window_closes VARCHAR(40) NOT NULL,
  team_ids TEXT NOT NULL,
  created_by VARCHAR(255) NOT NULL,
  launched_at VARCHAR(40) NULL,
  closed_at VARCHAR(40) NULL
)`;

export const CREATE_QUESTIONS_TABLE = `CREATE TABLE IF NOT EXISTS questions (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  review_id VARCHAR(36) NOT NULL,
  order_index INT NOT NULL,
  title VARCHAR(500) NOT NULL,
  help_text TEXT NULL,
  competency VARCHAR(255) NOT NULL,
  scale_min INT NOT NULL,
  scale_max INT NOT NULL
)`;

export const CREATE_PARTICIPANTS_TABLE = `CREATE TABLE IF NOT EXISTS participants (
  review_id VARCHAR(36) NOT NULL,
  account_id VARCHAR(255) NOT NULL,
  team_id VARCHAR(255) NOT NULL,
  manager_account_id VARCHAR(255) NOT NULL,
  PRIMARY KEY (review_id, account_id)
)`;

export const CREATE_ASSIGNMENTS_TABLE = `CREATE TABLE IF NOT EXISTS assignments (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  review_id VARCHAR(36) NOT NULL,
  reviewee_id VARCHAR(255) NOT NULL,
  reviewer_id VARCHAR(255) NOT NULL,
  type VARCHAR(16) NOT NULL,
  peer_label VARCHAR(1) NULL,
  collaboration_score INT NULL,
  reason TEXT NULL,
  status VARCHAR(20) NOT NULL,
  removed_at VARCHAR(40) NULL
)`;

export const CREATE_ANSWERS_TABLE = `CREATE TABLE IF NOT EXISTS answers (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  assignment_id VARCHAR(36) NOT NULL,
  question_id VARCHAR(36) NOT NULL,
  rating INT NOT NULL,
  comment TEXT NULL,
  updated_at VARCHAR(40) NOT NULL
)`;

export const CREATE_EVIDENCE_TABLE = `CREATE TABLE IF NOT EXISTS evidence (
  id VARCHAR(36) NOT NULL PRIMARY KEY,
  answer_id VARCHAR(36) NOT NULL,
  type VARCHAR(16) NOT NULL,
  external_id VARCHAR(255) NULL,
  title VARCHAR(500) NOT NULL,
  url VARCHAR(2048) NOT NULL,
  suggested_by_rovo BOOLEAN NOT NULL
)`;

export const CREATE_PERSON_SUMMARIES_TABLE = `CREATE TABLE IF NOT EXISTS person_summaries (
  review_id VARCHAR(36) NOT NULL,
  account_id VARCHAR(255) NOT NULL,
  strengths TEXT NOT NULL,
  where_to_grow TEXT NOT NULL,
  context TEXT NOT NULL,
  generated_at VARCHAR(40) NOT NULL,
  PRIMARY KEY (review_id, account_id)
)`;

/** Themes of a closed review as JSON: drafts and the reviewed person of each ref (D-16). */
export const CREATE_REVIEW_THEMES_TABLE = `CREATE TABLE IF NOT EXISTS review_themes (
  review_id VARCHAR(36) NOT NULL PRIMARY KEY,
  themes MEDIUMTEXT NOT NULL,
  generated_at VARCHAR(40) NOT NULL
)`;

/** Comparison themes as JSON, keyed by a hash of the reviews and people sent (D-18). */
export const CREATE_CROSS_PERIOD_THEMES_TABLE = `CREATE TABLE IF NOT EXISTS cross_period_themes (
  cache_key VARCHAR(64) NOT NULL PRIMARY KEY,
  themes MEDIUMTEXT NOT NULL,
  generated_at VARCHAR(40) NOT NULL
)`;

/** App settings written by Jira admins (D-06). Not a business entity. */
export const CREATE_APP_CONFIG_TABLE = `CREATE TABLE IF NOT EXISTS app_config (
  config_key VARCHAR(64) NOT NULL PRIMARY KEY,
  config_value VARCHAR(255) NOT NULL
)`;

/**
 * Concurrent autosaves could insert the same answer twice. Keeps the latest row of each
 * (assignment, question) pair so the unique index below can be created.
 */
export const DELETE_DUPLICATE_ANSWERS = `DELETE older FROM answers older
  JOIN answers newer
    ON older.assignment_id = newer.assignment_id
   AND older.question_id = newer.question_id
   AND (older.updated_at < newer.updated_at
     OR (older.updated_at = newer.updated_at AND older.id < newer.id))`;

/** Evidence of the answers removed above. */
export const DELETE_ORPHAN_EVIDENCE = `DELETE FROM evidence
  WHERE answer_id NOT IN (SELECT id FROM answers)`;

/** One answer per question and assignment: makes the answer upsert atomic. */
export const CREATE_ANSWERS_UNIQUE_INDEX = `CREATE UNIQUE INDEX IF NOT EXISTS
  answers_assignment_question ON answers (assignment_id, question_id)`;

/** D-07: reviews loaded as sample data. Not a business state. 0 for every existing row. */
export const ADD_REVIEWS_IS_SAMPLE_COLUMN = `ALTER TABLE reviews ADD COLUMN is_sample BOOLEAN NOT NULL DEFAULT 0`;

/**
 * Short-lived copy (15 minutes) of the evidence read from the Teamwork Graph for one reviewer
 * and reviewee. `fetched_at` is an ISO timestamp, like `seen_at`. Backend only.
 */
export const CREATE_EVIDENCE_COLLECTION_TABLE = `CREATE TABLE IF NOT EXISTS evidence_collection (
  reviewer_id VARCHAR(255) NOT NULL,
  reviewee_id VARCHAR(255) NOT NULL,
  period_from VARCHAR(32) NOT NULL,
  period_to VARCHAR(32) NOT NULL,
  payload MEDIUMTEXT NOT NULL,
  fetched_at VARCHAR(40) NOT NULL,
  fresh_for_ms INT NOT NULL DEFAULT 900000,
  PRIMARY KEY (reviewer_id, reviewee_id, period_from, period_to)
)`;

/** Which closed-review notices a person has dismissed. Holds no evaluation data. */
export const CREATE_CLOSED_NOTICES_TABLE = `CREATE TABLE IF NOT EXISTS closed_review_notices (
  account_id VARCHAR(255) NOT NULL,
  review_id VARCHAR(36) NOT NULL,
  seen_at VARCHAR(40) NOT NULL,
  PRIMARY KEY (account_id, review_id)
)`;
