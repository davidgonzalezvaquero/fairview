import { sql, type UpdateQueryResponse } from '@forge/sql';
import type { HrAccessSettings } from '../../shared/types';
import type { AppConfigStore } from '../domain/ports';

/** Current format: JSON `{ hrGroups, includeJiraAdmins }`. */
export const HR_ACCESS_KEY = 'hr-access';
/** Legacy format: a single group name. Read only; it is never written again. */
export const HR_GROUP_KEY = 'hr-group';

const DEFAULT_ACCESS: HrAccessSettings = { hrGroups: [], includeJiraAdmins: true };

const SELECT_VALUE = `SELECT config_value FROM app_config WHERE config_key = ? LIMIT 1`;
const UPDATE_VALUE = `UPDATE app_config SET config_value = ? WHERE config_key = ?`;
const INSERT_VALUE = `INSERT INTO app_config (config_key, config_value) VALUES (?, ?)`;

interface ConfigRow {
  readonly config_value: string;
}

const readValue = async (key: string): Promise<string | undefined> => {
  const result = await sql.prepare<ConfigRow>(SELECT_VALUE).bindParams(key).execute();
  return result.rows[0]?.config_value;
};

const parseAccess = (raw: string): HrAccessSettings | undefined => {
  try {
    const parsed: unknown = JSON.parse(raw);
    if (typeof parsed !== 'object' || parsed === null) return undefined;
    const { hrGroups, includeJiraAdmins } = parsed as Record<string, unknown>;
    if (
      !Array.isArray(hrGroups) ||
      hrGroups.some((group) => typeof group !== 'string') ||
      typeof includeJiraAdmins !== 'boolean'
    ) {
      return undefined;
    }
    return { hrGroups: hrGroups as string[], includeJiraAdmins };
  } catch {
    return undefined;
  }
};

export const sqlAppConfigStore: AppConfigStore = {
  async getHrAccess(): Promise<HrAccessSettings> {
    const current = await readValue(HR_ACCESS_KEY);
    const parsed = current === undefined ? undefined : parseAccess(current);
    if (parsed) return parsed;
    const legacyGroup = (await readValue(HR_GROUP_KEY))?.trim();
    return legacyGroup ? { hrGroups: [legacyGroup], includeJiraAdmins: false } : DEFAULT_ACCESS;
  },

  async setHrAccess(access: HrAccessSettings): Promise<void> {
    const value = JSON.stringify({
      hrGroups: access.hrGroups,
      includeJiraAdmins: access.includeJiraAdmins,
    });
    const update = await sql
      .prepare<UpdateQueryResponse>(UPDATE_VALUE)
      .bindParams(value, HR_ACCESS_KEY)
      .execute();
    if (update.rows.affectedRows === 0) {
      await sql
        .prepare<UpdateQueryResponse>(INSERT_VALUE)
        .bindParams(HR_ACCESS_KEY, value)
        .execute();
    }
  },
};
