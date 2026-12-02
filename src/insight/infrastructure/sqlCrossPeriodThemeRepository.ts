import { sql, type UpdateQueryResponse } from '@forge/sql';
import { createHash } from 'node:crypto';
import type { CrossPeriodThemeView } from '../../shared/types';
import type { CrossPeriodThemeKey, CrossPeriodThemeRepository } from '../domain/ports';
import { mapAll, parseJson, toCrossPeriodTheme } from './storedThemeJson';

interface ThemesRow {
  readonly themes: string;
}

const SELECT_THEMES = `SELECT themes FROM cross_period_themes WHERE cache_key = ? LIMIT 1`;
/** The no-op update keeps the first stored themes without hiding other errors. */
const INSERT_THEMES = `INSERT INTO cross_period_themes (cache_key, themes, generated_at)
  VALUES (?, ?, ?)
  ON DUPLICATE KEY UPDATE cache_key = cache_key`;

/** Same reviews and people in any order give the same key; no accountId is stored (D-03). */
const hashOf = ({ reviews }: CrossPeriodThemeKey): string =>
  createHash('sha256')
    .update(
      JSON.stringify(
        reviews.map(({ reviewId, personIds }) => [reviewId, [...personIds].sort()]),
      ),
    )
    .digest('hex');

export const sqlCrossPeriodThemeRepository: CrossPeriodThemeRepository = {
  async findThemes(key): Promise<readonly CrossPeriodThemeView[] | null> {
    const result = await sql.prepare<ThemesRow>(SELECT_THEMES).bindParams(hashOf(key)).execute();
    const row = result.rows[0];
    return row ? mapAll(parseJson(row.themes), toCrossPeriodTheme) : null;
  },

  async saveThemes(key, themes, generatedAt): Promise<void> {
    const stored = themes.map(({ title, tone, trend }) => ({ title, tone, trend }));
    await sql
      .prepare<UpdateQueryResponse>(INSERT_THEMES)
      .bindParams(hashOf(key), JSON.stringify(stored), generatedAt)
      .execute();
  },
};
