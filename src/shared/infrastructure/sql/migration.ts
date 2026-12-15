import { migrationRunner } from '@forge/sql';
import { logError } from '../../logError';
import {
  ADD_REVIEWS_IS_SAMPLE_COLUMN,
  CREATE_ANSWERS_TABLE,
  CREATE_ANSWERS_UNIQUE_INDEX,
  CREATE_APP_CONFIG_TABLE,
  CREATE_ASSIGNMENTS_TABLE,
  CREATE_CLOSED_NOTICES_TABLE,
  CREATE_CROSS_PERIOD_THEMES_TABLE,
  CREATE_EVIDENCE_COLLECTION_TABLE,
  CREATE_EVIDENCE_TABLE,
  CREATE_PARTICIPANTS_TABLE,
  CREATE_PERSON_SUMMARIES_TABLE,
  CREATE_QUESTIONS_TABLE,
  CREATE_REVIEWS_TABLE,
  DELETE_DUPLICATE_ANSWERS,
  DELETE_ORPHAN_EVIDENCE,
  CREATE_REVIEW_THEMES_TABLE,
} from './schema';

/** Exactly one migrationRunner invocation for the whole app. */
const migrations = migrationRunner
  .enqueue('v001_create_reviews_table', CREATE_REVIEWS_TABLE)
  .enqueue('v002_create_questions_table', CREATE_QUESTIONS_TABLE)
  .enqueue('v003_create_participants_table', CREATE_PARTICIPANTS_TABLE)
  .enqueue('v004_create_assignments_table', CREATE_ASSIGNMENTS_TABLE)
  .enqueue('v005_create_answers_table', CREATE_ANSWERS_TABLE)
  .enqueue('v006_create_evidence_table', CREATE_EVIDENCE_TABLE)
  .enqueue('v007_create_person_summaries_table', CREATE_PERSON_SUMMARIES_TABLE)
  .enqueue('v008_create_app_config_table', CREATE_APP_CONFIG_TABLE)
  .enqueue('v009_create_review_themes_table', CREATE_REVIEW_THEMES_TABLE)
  .enqueue('v010_create_cross_period_themes_table', CREATE_CROSS_PERIOD_THEMES_TABLE)
  .enqueue('v011_delete_duplicate_answers', DELETE_DUPLICATE_ANSWERS)
  .enqueue('v012_delete_orphan_evidence', DELETE_ORPHAN_EVIDENCE)
  .enqueue('v013_answers_unique_index', CREATE_ANSWERS_UNIQUE_INDEX)
  .enqueue('v014_create_closed_notices_table', CREATE_CLOSED_NOTICES_TABLE)
  .enqueue('v015_add_reviews_is_sample', ADD_REVIEWS_IS_SAMPLE_COLUMN)
  .enqueue('v016_create_evidence_collection_table', CREATE_EVIDENCE_COLLECTION_TABLE);

let migrationsPromise: Promise<void> | undefined;

const applyMigrations = async (): Promise<void> => {
  await migrations.run();
};

/**
 * Safe to call from the scheduled trigger and from resolvers: the DDL is
 * idempotent, so a fresh installation can serve its first invoke without
 * waiting for the next hourly trigger. Failures are not cached.
 */
export const runMigrations = (): Promise<void> => {
  if (!migrationsPromise) {
    migrationsPromise = applyMigrations().catch((error: unknown) => {
      migrationsPromise = undefined;
      throw error;
    });
  }
  return migrationsPromise;
};

interface ScheduledResponse {
  readonly statusCode: 204 | 500;
}

/** Wired to the hourly `fairview-sql-schema` scheduledTrigger in manifest.yml. */
export const handler = async (): Promise<ScheduledResponse> => {
  try {
    await runMigrations();
    return { statusCode: 204 };
  } catch (error) {
    logError('Fairview SQL migration failed', error);
    return { statusCode: 500 };
  }
};
