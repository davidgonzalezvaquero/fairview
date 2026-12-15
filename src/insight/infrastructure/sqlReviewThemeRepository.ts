import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { ReviewThemeRepository, StoredReviewThemes } from '../domain/ports';
import { mapAll, parseJson, readThemesObject, toDraft, toRefEntry } from './storedThemeJson';

interface ThemesRow {
  readonly themes: string;
}

const SELECT_THEMES = `SELECT themes FROM review_themes WHERE review_id = ? LIMIT 1`;
/** The no-op update keeps the first stored themes without hiding other errors. */
const INSERT_THEMES = `INSERT INTO review_themes (review_id, themes, generated_at)
  VALUES (?, ?, ?)
  ON DUPLICATE KEY UPDATE review_id = review_id`;

/** Copied field by field: nothing beyond the contract is stored. */
const serialize = ({ drafts, revieweeByRef }: StoredReviewThemes): string =>
  JSON.stringify({
    drafts: drafts.map(({ title, tone, refs }) => ({ title, tone, refs })),
    revieweeByRef: [...revieweeByRef],
  });

const deserialize = (text: string): StoredReviewThemes | null => {
  const value = readThemesObject(parseJson(text));
  if (!value) return null;
  const drafts = mapAll(value.drafts, toDraft);
  const entries = mapAll(value.revieweeByRef, toRefEntry);
  return drafts && entries ? { drafts, revieweeByRef: new Map(entries) } : null;
};

export const sqlReviewThemeRepository: ReviewThemeRepository = {
  async findThemes(reviewId): Promise<StoredReviewThemes | null> {
    const result = await sql.prepare<ThemesRow>(SELECT_THEMES).bindParams(reviewId).execute();
    const row = result.rows[0];
    return row ? deserialize(row.themes) : null;
  },

  async saveThemes(reviewId, themes, generatedAt): Promise<void> {
    await sql
      .prepare<UpdateQueryResponse>(INSERT_THEMES)
      .bindParams(reviewId, serialize(themes), generatedAt)
      .execute();
  },
};
